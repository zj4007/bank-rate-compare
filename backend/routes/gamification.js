const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const { authMiddleware } = require('../middleware/auth');

router.get('/list', async (req, res) => {
  try {
    const [achievements] = await pool.query(
      'SELECT * FROM achievements WHERE is_active = 1 ORDER BY condition_value ASC'
    );

    res.json({
      code: 0,
      data: achievements
    });
  } catch (error) {
    console.error('获取成就列表错误:', error);
    res.json({
      code: -1,
      message: '获取成就列表失败'
    });
  }
});

router.get('/my', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;

    const [userAchievements] = await pool.query(`
      SELECT ua.*, a.name, a.description, a.icon, a.points_reward, a.condition_type, a.condition_value
      FROM user_achievements ua
      JOIN achievements a ON ua.achievement_id = a.id
      WHERE ua.user_id = ?
      ORDER BY ua.earned_at DESC
    `, [userId]);

    const [allAchievements] = await pool.query(
      'SELECT * FROM achievements WHERE is_active = 1'
    );

    const earnedIds = userAchievements.map(ua => ua.achievement_id);
    const notEarned = allAchievements.filter(a => !earnedIds.includes(a.id));

    const [userPoints] = await pool.query(
      'SELECT * FROM user_points WHERE user_id = ?',
      [userId]
    );

    const progress = await Promise.all(notEarned.map(async (a) => {
      let current = 0;
      if (a.condition_type === 'checkin_days') {
        const [checkinCount] = await pool.query(
          'SELECT COUNT(*) as count FROM checkin_records WHERE user_id = ?',
          [userId]
        );
        current = checkinCount[0].count;
      } else if (a.condition_type === 'total_points') {
        current = userPoints[0]?.total_points || 0;
      } else if (a.condition_type === 'comments_count') {
        const [commentCount] = await pool.query(
          'SELECT COUNT(*) as count FROM product_comments WHERE user_id = ?',
          [userId]
        );
        current = commentCount[0].count;
      } else if (a.condition_type === 'shares_count') {
        const [shareCount] = await pool.query(
          'SELECT COUNT(*) as count FROM share_records WHERE user_id = ?',
          [userId]
        );
        current = shareCount[0].count;
      }

      return {
        ...a,
        progress: Math.min(Math.floor((current / a.condition_value) * 100), 100),
        current,
        isEarned: false
      };
    }));

    res.json({
      code: 0,
      data: {
        earned: userAchievements,
        notEarned: progress,
        total: allAchievements.length,
        earnedCount: userAchievements.length
      }
    });
  } catch (error) {
    console.error('获取我的成就错误:', error);
    res.json({
      code: -1,
      message: '获取我的成就失败'
    });
  }
});

router.get('/leaderboard', async (req, res) => {
  try {
    const { type = 'points', page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query, params;

    if (type === 'points') {
      query = `
        SELECT up.*, u.nickname, u.avatar, u.is_vip
        FROM user_points up
        JOIN users u ON up.user_id = u.id
        ORDER BY up.total_points DESC
        LIMIT ? OFFSET ?
      `;
      params = [parseInt(limit), offset];
    } else if (type === 'checkin') {
      query = `
        SELECT 
          u.id as user_id,
          u.nickname,
          u.avatar,
          u.is_vip,
          COUNT(cr.id) as checkin_count
        FROM users u
        LEFT JOIN checkin_records cr ON u.id = cr.user_id
        GROUP BY u.id
        ORDER BY checkin_count DESC
        LIMIT ? OFFSET ?
      `;
      params = [parseInt(limit), offset];
    } else if (type === 'achievements') {
      query = `
        SELECT 
          u.id as user_id,
          u.nickname,
          u.avatar,
          u.is_vip,
          COUNT(ua.id) as achievement_count
        FROM users u
        LEFT JOIN user_achievements ua ON u.id = ua.user_id
        GROUP BY u.id
        ORDER BY achievement_count DESC
        LIMIT ? OFFSET ?
      `;
      params = [parseInt(limit), offset];
    } else {
      return res.json({
        code: -1,
        message: '无效的排行榜类型'
      });
    }

    const [leaderboard] = await pool.query(query, params);

    res.json({
      code: 0,
      data: {
        type,
        leaderboard
      }
    });
  } catch (error) {
    console.error('获取排行榜错误:', error);
    res.json({
      code: -1,
      message: '获取排行榜失败'
    });
  }
});

router.get('/my-rank', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { type = 'points' } = req.query;

    let rank = 0;
    let total = 0;

    if (type === 'points') {
      const [rankResult] = await pool.query(`
        SELECT 
          (SELECT COUNT(*) + 1 FROM user_points up2 WHERE up2.total_points > up1.total_points) as rank,
          (SELECT COUNT(*) FROM user_points) as total
        FROM user_points up1
        WHERE up1.user_id = ?
      `, [userId]);

      if (rankResult.length > 0) {
        rank = rankResult[0].rank;
        total = rankResult[0].total;
      }
    } else if (type === 'checkin') {
      const [rankResult] = await pool.query(`
        SELECT 
          (SELECT COUNT(*) + 1 FROM (
            SELECT user_id, COUNT(*) as checkin_count 
            FROM checkin_records 
            GROUP BY user_id
          ) cr2 WHERE cr2.checkin_count > cr1.checkin_count) as rank,
          (SELECT COUNT(DISTINCT user_id) FROM checkin_records) as total
        FROM (
          SELECT user_id, COUNT(*) as checkin_count 
          FROM checkin_records 
          WHERE user_id = ?
          GROUP BY user_id
        ) cr1
      `, [userId]);

      if (rankResult.length > 0) {
        rank = rankResult[0].rank;
        total = rankResult[0].total;
      }
    } else if (type === 'achievements') {
      const [rankResult] = await pool.query(`
        SELECT 
          (SELECT COUNT(*) + 1 FROM (
            SELECT user_id, COUNT(*) as achievement_count 
            FROM user_achievements 
            GROUP BY user_id
          ) ua2 WHERE ua2.achievement_count > ua1.achievement_count) as rank,
          (SELECT COUNT(DISTINCT user_id) FROM user_achievements) as total
        FROM (
          SELECT user_id, COUNT(*) as achievement_count 
          FROM user_achievements 
          WHERE user_id = ?
          GROUP BY user_id
        ) ua1
      `, [userId]);

      if (rankResult.length > 0) {
        rank = rankResult[0].rank;
        total = rankResult[0].total;
      }
    }

    res.json({
      code: 0,
      data: {
        type,
        rank,
        total,
        percentage: total > 0 ? Math.floor((rank / total) * 100) : 0
      }
    });
  } catch (error) {
    console.error('获取我的排名错误:', error);
    res.json({
      code: -1,
      message: '获取我的排名失败'
    });
  }
});

router.post('/lottery/daily', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const today = new Date().toISOString().split('T')[0];

    const [existing] = await pool.query(
      'SELECT * FROM lottery_records WHERE user_id = ? AND lottery_type = ? AND DATE(created_at) = ?',
      [userId, 'daily_checkin', today]
    );

    if (existing.length > 0) {
      return res.json({
        code: -1,
        message: '今日已抽奖'
      });
    }

    const prize = drawPrize();

    await pool.query(
      'INSERT INTO lottery_records (user_id, lottery_type, prize_type, prize_value, prize_name) VALUES (?, ?, ?, ?, ?)',
      [userId, 'daily_checkin', prize.type, prize.value, prize.name]
    );

    if (prize.type === 'points') {
      await pool.query(
        'INSERT INTO point_records (user_id, points, type, description) VALUES (?, ?, ?, ?)',
        [userId, prize.value, 'lottery', '每日签到抽奖奖励']
      );

      await pool.query(
        'UPDATE user_points SET points = points + ?, total_points = total_points + ? WHERE user_id = ?',
        [prize.value, prize.value, userId]
      );
    } else if (prize.type === 'vip_days') {
      const [userInfo] = await pool.query(
        'SELECT vip_expire_at FROM users WHERE id = ?',
        [userId]
      );

      let newExpireAt = new Date();
      if (userInfo[0].vip_expire_at && new Date(userInfo[0].vip_expire_at) > new Date()) {
        newExpireAt = new Date(userInfo[0].vip_expire_at);
      }
      newExpireAt.setDate(newExpireAt.getDate() + prize.value);

      await pool.query(
        'UPDATE users SET is_vip = 1, vip_expire_at = ? WHERE id = ?',
        [newExpireAt, userId]
      );

      await pool.query(
        'INSERT INTO vip_experience_records (user_id, days, source, expire_at) VALUES (?, ?, ?, ?)',
        [userId, prize.value, 'lottery', newExpireAt]
      );
    }

    res.json({
      code: 0,
      message: '抽奖成功',
      data: prize
    });
  } catch (error) {
    console.error('每日抽奖错误:', error);
    res.json({
      code: -1,
      message: '抽奖失败'
    });
  }
});

router.get('/lottery/history', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [records] = await pool.query(
      'SELECT * FROM lottery_records WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, parseInt(limit), offset]
    );

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM lottery_records WHERE user_id = ?',
      [userId]
    );

    res.json({
      code: 0,
      data: {
        records,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取抽奖历史错误:', error);
    res.json({
      code: -1,
      message: '获取抽奖历史失败'
    });
  }
});

function drawPrize() {
  const prizes = [
    { type: 'points', value: 5, name: '5积分', weight: 40 },
    { type: 'points', value: 10, name: '10积分', weight: 30 },
    { type: 'points', value: 20, name: '20积分', weight: 20 },
    { type: 'points', value: 50, name: '50积分', weight: 8 },
    { type: 'vip_days', value: 1, name: '1天VIP体验', weight: 1.5 },
    { type: 'vip_days', value: 3, name: '3天VIP体验', weight: 0.4 },
    { type: 'nothing', value: 0, name: '谢谢参与', weight: 0.1 }
  ];

  const totalWeight = prizes.reduce((sum, p) => sum + p.weight, 0);
  let random = Math.random() * totalWeight;

  for (const prize of prizes) {
    random -= prize.weight;
    if (random <= 0) {
      return prize;
    }
  }

  return prizes[0];
}

module.exports = router;
