const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const { authMiddleware } = require('../middleware/auth');

router.get('/status', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const today = new Date().toISOString().split('T')[0];

    const [todayRecord] = await pool.query(
      'SELECT * FROM checkin_records WHERE user_id = ? AND checkin_date = ?',
      [userId, today]
    );

    const [lastRecord] = await pool.query(
      'SELECT * FROM checkin_records WHERE user_id = ? ORDER BY checkin_date DESC LIMIT 1',
      [userId]
    );

    let consecutiveDays = 0;
    if (lastRecord.length > 0) {
      const lastDate = new Date(lastRecord[0].checkin_date);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastDate.toISOString().split('T')[0] === yesterday.toISOString().split('T')[0]) {
        consecutiveDays = lastRecord[0].consecutive_days;
      } else if (lastDate.toISOString().split('T')[0] !== today) {
        consecutiveDays = 0;
      }
    }

    const isCheckedIn = todayRecord.length > 0;

    res.json({
      code: 0,
      data: {
        isCheckedIn,
        consecutiveDays: consecutiveDays,
        todayPoints: isCheckedIn ? todayRecord[0].points_earned : calculateCheckinPoints(consecutiveDays + 1)
      }
    });
  } catch (error) {
    console.error('获取签到状态错误:', error);
    res.json({
      code: -1,
      message: '获取签到状态失败'
    });
  }
});

router.post('/checkin', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const today = new Date().toISOString().split('T')[0];

    const [existing] = await pool.query(
      'SELECT * FROM checkin_records WHERE user_id = ? AND checkin_date = ?',
      [userId, today]
    );

    if (existing.length > 0) {
      return res.json({
        code: -1,
        message: '今日已签到'
      });
    }

    const [lastRecord] = await pool.query(
      'SELECT * FROM checkin_records WHERE user_id = ? ORDER BY checkin_date DESC LIMIT 1',
      [userId]
    );

    let consecutiveDays = 1;
    if (lastRecord.length > 0) {
      const lastDate = new Date(lastRecord[0].checkin_date);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastDate.toISOString().split('T')[0] === yesterday.toISOString().split('T')[0]) {
        consecutiveDays = lastRecord[0].consecutive_days + 1;
      }
    }

    const points = calculateCheckinPoints(consecutiveDays);

    await pool.query('START TRANSACTION');

    await pool.query(
      'INSERT INTO checkin_records (user_id, checkin_date, consecutive_days, points_earned) VALUES (?, ?, ?, ?)',
      [userId, today, consecutiveDays, points]
    );

    const [userPoints] = await pool.query(
      'SELECT * FROM user_points WHERE user_id = ? FOR UPDATE',
      [userId]
    );

    if (userPoints.length === 0) {
      const level = calculateLevel(points);
      await pool.query(
        'INSERT INTO user_points (user_id, points, level, total_points) VALUES (?, ?, ?, ?)',
        [userId, points, level, points]
      );
    } else {
      const newPoints = userPoints[0].points + points;
      const totalPoints = userPoints[0].total_points + points;
      const level = calculateLevel(totalPoints);
      await pool.query(
        'UPDATE user_points SET points = ?, level = ?, total_points = ? WHERE user_id = ?',
        [newPoints, level, totalPoints, userId]
      );
    }

    await pool.query(
      'INSERT INTO point_records (user_id, points, type, description) VALUES (?, ?, ?, ?)',
      [userId, points, 'checkin', `连续签到${consecutiveDays}天奖励`]
    );

    await pool.query('COMMIT');

    const reward = checkVipReward(consecutiveDays);

    res.json({
      code: 0,
      message: '签到成功',
      data: {
        points,
        consecutiveDays,
        reward
      }
    });
  } catch (error) {
    await pool.query('ROLLBACK');
    console.error('签到错误:', error);
    res.json({
      code: -1,
      message: '签到失败'
    });
  }
});

router.get('/calendar', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { year, month } = req.query;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const [records] = await pool.query(
      'SELECT checkin_date, consecutive_days, points_earned FROM checkin_records WHERE user_id = ? AND checkin_date BETWEEN ? AND ? ORDER BY checkin_date ASC',
      [userId, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]]
    );

    res.json({
      code: 0,
      data: {
        year,
        month,
        records: records.map(r => ({
          date: r.checkin_date,
          consecutiveDays: r.consecutive_days,
          points: r.points_earned
        }))
      }
    });
  } catch (error) {
    console.error('获取签到日历错误:', error);
    res.json({
      code: -1,
      message: '获取签到日历失败'
    });
  }
});

router.get('/history', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { page = 1, limit = 30 } = req.query;
    const offset = (page - 1) * limit;

    const [records] = await pool.query(
      'SELECT * FROM checkin_records WHERE user_id = ? ORDER BY checkin_date DESC LIMIT ? OFFSET ?',
      [userId, parseInt(limit), offset]
    );

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM checkin_records WHERE user_id = ?',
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
    console.error('获取签到历史错误:', error);
    res.json({
      code: -1,
      message: '获取签到历史失败'
    });
  }
});

function calculateCheckinPoints(consecutiveDays) {
  const basePoints = 10;
  const bonusPoints = Math.floor(consecutiveDays / 7) * 10;
  return Math.min(basePoints + bonusPoints, 50);
}

function calculateLevel(totalPoints) {
  const levels = [
    { level: 1, requiredPoints: 0 },
    { level: 2, requiredPoints: 100 },
    { level: 3, requiredPoints: 500 },
    { level: 4, requiredPoints: 1000 },
    { level: 5, requiredPoints: 5000 }
  ];

  for (let i = levels.length - 1; i >= 0; i--) {
    if (totalPoints >= levels[i].requiredPoints) {
      return levels[i].level;
    }
  }
  return 1;
}

function checkVipReward(consecutiveDays) {
  if (consecutiveDays === 7) {
    return { type: 'vip', days: 3, description: '连续签到7天，赠送3天VIP体验' };
  } else if (consecutiveDays === 30) {
    return { type: 'vip', days: 7, description: '连续签到30天，赠送7天VIP体验' };
  }
  return null;
}

module.exports = router;
