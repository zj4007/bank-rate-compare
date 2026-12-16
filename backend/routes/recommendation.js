const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const { authMiddleware } = require('../middleware/auth');

router.get('/products', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { type, limit = 10 } = req.query;

    const [behaviors] = await pool.query(
      'SELECT * FROM user_behavior WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [userId]
    );

    const preferences = analyzePreferences(behaviors);

    let recommendations = [];

    if (type === 'current') {
      recommendations = await getRecommendationsForCurrent(preferences, limit);
    } else if (type === 'fixed') {
      recommendations = await getRecommendationsForFixed(preferences, limit);
    } else if (type === 'usd') {
      recommendations = await getRecommendationsForUSD(preferences, limit);
    } else {
      const currentRecs = await getRecommendationsForCurrent(preferences, Math.ceil(limit / 3));
      const fixedRecs = await getRecommendationsForFixed(preferences, Math.ceil(limit / 3));
      const usdRecs = await getRecommendationsForUSD(preferences, Math.ceil(limit / 3));
      recommendations = [...currentRecs, ...fixedRecs, ...usdRecs].slice(0, limit);
    }

    res.json({
      code: 0,
      data: {
        recommendations,
        preferences
      }
    });
  } catch (error) {
    console.error('获取推荐产品错误:', error);
    res.json({
      code: -1,
      message: '获取推荐产品失败'
    });
  }
});

router.get('/report', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { period = 'week' } = req.query;

    const [userInfo] = await pool.query(
      'SELECT is_vip, vip_expire_at FROM users WHERE id = ?',
      [userId]
    );

    if (!userInfo[0].is_vip) {
      return res.json({
        code: -1,
        message: 'VIP专属功能，请先开通VIP'
      });
    }

    let startDate;
    const endDate = new Date();

    if (period === 'week') {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
    } else {
      startDate = new Date();
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    const [behaviors] = await pool.query(
      'SELECT * FROM user_behavior WHERE user_id = ? AND created_at >= ? ORDER BY created_at DESC',
      [userId, startDate]
    );

    const preferences = analyzePreferences(behaviors);

    const [topProducts] = await pool.query(`
      SELECT 
        bank_name,
        COUNT(*) as view_count
      FROM user_behavior 
      WHERE user_id = ? AND action_type = 'view' AND created_at >= ?
      GROUP BY bank_name
      ORDER BY view_count DESC
      LIMIT 5
    `, [userId, startDate]);

    const [favorites] = await pool.query(
      'SELECT * FROM favorites WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
      [userId]
    );

    const recommendations = await getPersonalizedRecommendations(preferences, 5);

    res.json({
      code: 0,
      data: {
        period,
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        preferences,
        topBanks: topProducts,
        favorites,
        recommendations
      }
    });
  } catch (error) {
    console.error('获取个性化报告错误:', error);
    res.json({
      code: -1,
      message: '获取个性化报告失败'
    });
  }
});

router.post('/track', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { actionType, contentType, bankName, productId, searchKeywords } = req.body;

    if (!actionType || !contentType) {
      return res.json({
        code: -1,
        message: '参数不完整'
      });
    }

    await pool.query(
      'INSERT INTO user_behavior (user_id, action_type, content_type, bank_name, product_id, search_keywords) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, actionType, contentType, bankName, productId, searchKeywords]
    );

    if (actionType === 'view') {
      const [userPoints] = await pool.query(
        'SELECT * FROM user_points WHERE user_id = ?',
        [userId]
      );

      if (userPoints.length > 0) {
        const today = new Date().toISOString().split('T')[0];
        const [todayRecords] = await pool.query(
          'SELECT COUNT(*) as count FROM point_records WHERE user_id = ? AND type = ? AND DATE(created_at) = ?',
          [userId, 'view', today]
        );

        if (todayRecords[0].count < 5) {
          await pool.query(
            'INSERT INTO point_records (user_id, points, type, description) VALUES (?, 1, ?, ?)',
            [userId, 'view', '浏览产品奖励']
          );

          await pool.query(
            'UPDATE user_points SET points = points + 1, total_points = total_points + 1 WHERE user_id = ?',
            [userId]
          );
        }
      }
    }

    res.json({
      code: 0,
      message: '行为记录成功'
    });
  } catch (error) {
    console.error('记录行为错误:', error);
    res.json({
      code: -1,
      message: '记录行为失败'
    });
  }
});

function analyzePreferences(behaviors) {
  const preferences = {
    preferredBanks: {},
    preferredTypes: {},
    preferredTerms: {},
    riskLevel: 'moderate',
    investmentGoal: 'growth'
  };

  behaviors.forEach(behavior => {
    if (behavior.bank_name) {
      preferences.preferredBanks[behavior.bank_name] = (preferences.preferredBanks[behavior.bank_name] || 0) + 1;
    }

    if (behavior.content_type) {
      preferences.preferredTypes[behavior.content_type] = (preferences.preferredTypes[behavior.content_type] || 0) + 1;
    }

    if (behavior.search_keywords) {
      const keywords = behavior.search_keywords.split(/[,，\s]+/);
      keywords.forEach(keyword => {
        if (['短期', '3个月', '6个月'].includes(keyword)) {
          preferences.preferredTerms['short'] = (preferences.preferredTerms['short'] || 0) + 1;
        } else if (['长期', '1年', '2年', '3年'].includes(keyword)) {
          preferences.preferredTerms['long'] = (preferences.preferredTerms['long'] || 0) + 1;
        }
      });
    }
  });

  return preferences;
}

async function getRecommendationsForCurrent(preferences, limit) {
  const [products] = await pool.query(`
    SELECT 
      bank_name,
      product_name,
      rate,
      min_amount,
      update_time
    FROM current_rates 
    ORDER BY rate DESC 
    LIMIT ?
  `, [limit]);

  return products.map(p => ({
    type: 'current',
    bankName: p.bank_name,
    productName: p.product_name,
    rate: p.rate,
    minAmount: p.min_amount,
    updateTime: p.update_time,
    matchScore: calculateMatchScore(p, preferences)
  })).sort((a, b) => b.matchScore - a.matchScore);
}

async function getRecommendationsForFixed(preferences, limit) {
  const [products] = await pool.query(`
    SELECT 
      bank_name,
      term,
      rate,
      min_amount,
      update_time
    FROM fixed_rates 
    ORDER BY rate DESC 
    LIMIT ?
  `, [limit]);

  return products.map(p => ({
    type: 'fixed',
    bankName: p.bank_name,
    term: p.term,
    rate: p.rate,
    minAmount: p.min_amount,
    updateTime: p.update_time,
    matchScore: calculateMatchScore(p, preferences)
  })).sort((a, b) => b.matchScore - a.matchScore);
}

async function getRecommendationsForUSD(preferences, limit) {
  const [products] = await pool.query(`
    SELECT 
      bank_name,
      term,
      rate,
      min_amount,
      update_time
    FROM usd_rates 
    ORDER BY rate DESC 
    LIMIT ?
  `, [limit]);

  return products.map(p => ({
    type: 'usd',
    bankName: p.bank_name,
    term: p.term,
    rate: p.rate,
    minAmount: p.min_amount,
    updateTime: p.update_time,
    matchScore: calculateMatchScore(p, preferences)
  })).sort((a, b) => b.matchScore - a.matchScore);
}

async function getPersonalizedRecommendations(preferences, limit) {
  const allRecs = [
    ...(await getRecommendationsForCurrent(preferences, Math.ceil(limit / 3))),
    ...(await getRecommendationsForFixed(preferences, Math.ceil(limit / 3))),
    ...(await getRecommendationsForUSD(preferences, Math.ceil(limit / 3)))
  ];

  return allRecs.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
}

function calculateMatchScore(product, preferences) {
  let score = 0;

  if (product.bankName && preferences.preferredBanks[product.bankName]) {
    score += preferences.preferredBanks[product.bankName] * 2;
  }

  if (product.rate) {
    score += product.rate * 10;
  }

  return score;
}

module.exports = router;
