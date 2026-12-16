const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const { authMiddleware } = require('../middleware/auth');

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;

    const [userPoints] = await pool.query(
      'SELECT * FROM user_points WHERE user_id = ?',
      [userId]
    );

    if (userPoints.length === 0) {
      await pool.query(
        'INSERT INTO user_points (user_id, points, level, total_points) VALUES (?, 0, 1, 0)',
        [userId]
      );
      return res.json({
        code: 0,
        data: {
          points: 0,
          level: 1,
          totalPoints: 0,
          levelName: '新手',
          nextLevelPoints: 100,
          progress: 0
        }
      });
    }

    const points = userPoints[0];
    const levelConfig = getLevelConfig(points.level);
    const nextLevelConfig = getLevelConfig(points.level + 1);
    const progress = nextLevelConfig 
      ? Math.floor((points.total_points / nextLevelConfig.requiredPoints) * 100)
      : 100;

    res.json({
      code: 0,
      data: {
        points: points.points,
        level: points.level,
        totalPoints: points.total_points,
        levelName: levelConfig.name,
        nextLevelPoints: nextLevelConfig ? nextLevelConfig.requiredPoints : points.total_points,
        progress: progress
      }
    });
  } catch (error) {
    console.error('获取积分信息错误:', error);
    res.json({
      code: -1,
      message: '获取积分信息失败'
    });
  }
});

router.get('/records', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { page = 1, limit = 20, type } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM point_records WHERE user_id = ?';
    const params = [userId];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [records] = await pool.query(query, params);

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM point_records WHERE user_id = ?' + (type ? ' AND type = ?' : ''),
      type ? [userId, type] : [userId]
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
    console.error('获取积分记录错误:', error);
    res.json({
      code: -1,
      message: '获取积分记录失败'
    });
  }
});

router.post('/add', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { points, type, description } = req.body;

    if (!points || !type) {
      return res.json({
        code: -1,
        message: '参数不完整'
      });
    }

    await pool.query('START TRANSACTION');

    const [userPoints] = await pool.query(
      'SELECT * FROM user_points WHERE user_id = ? FOR UPDATE',
      [userId]
    );

    let currentPoints, currentLevel, totalPoints;

    if (userPoints.length === 0) {
      currentPoints = points;
      currentLevel = 1;
      totalPoints = points;
      await pool.query(
        'INSERT INTO user_points (user_id, points, level, total_points) VALUES (?, ?, ?, ?)',
        [userId, currentPoints, currentLevel, totalPoints]
      );
    } else {
      currentPoints = userPoints[0].points + points;
      totalPoints = userPoints[0].total_points + points;
      currentLevel = calculateLevel(totalPoints);
      await pool.query(
        'UPDATE user_points SET points = ?, level = ?, total_points = ? WHERE user_id = ?',
        [currentPoints, currentLevel, totalPoints, userId]
      );
    }

    await pool.query(
      'INSERT INTO point_records (user_id, points, type, description) VALUES (?, ?, ?, ?)',
      [userId, points, type, description || '积分奖励']
    );

    await pool.query('COMMIT');

    res.json({
      code: 0,
      message: '积分添加成功',
      data: {
        points: currentPoints,
        level: currentLevel,
        totalPoints: totalPoints
      }
    });
  } catch (error) {
    await pool.query('ROLLBACK');
    console.error('添加积分错误:', error);
    res.json({
      code: -1,
      message: '添加积分失败'
    });
  }
});

router.post('/redeem', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { points, rewardType } = req.body;

    if (!points || !rewardType) {
      return res.json({
        code: -1,
        message: '参数不完整'
      });
    }

    const [userPoints] = await pool.query(
      'SELECT * FROM user_points WHERE user_id = ?',
      [userId]
    );

    if (userPoints.length === 0 || userPoints[0].points < points) {
      return res.json({
        code: -1,
        message: '积分不足'
      });
    }

    await pool.query('START TRANSACTION');

    const newPoints = userPoints[0].points - points;
    await pool.query(
      'UPDATE user_points SET points = ? WHERE user_id = ?',
      [newPoints, userId]
    );

    await pool.query(
      'INSERT INTO point_records (user_id, points, type, description) VALUES (?, ?, ?, ?)',
      [userId, -points, 'redeem', `兑换${rewardType}`]
    );

    await pool.query('COMMIT');

    res.json({
      code: 0,
      message: '兑换成功',
      data: {
        points: newPoints
      }
    });
  } catch (error) {
    await pool.query('ROLLBACK');
    console.error('兑换积分错误:', error);
    res.json({
      code: -1,
      message: '兑换失败'
    });
  }
});

function getLevelConfig(level) {
  const levels = [
    { level: 1, name: '新手', requiredPoints: 0 },
    { level: 2, name: '进阶', requiredPoints: 100 },
    { level: 3, name: '专家', requiredPoints: 500 },
    { level: 4, name: '大师', requiredPoints: 1000 },
    { level: 5, name: '传奇', requiredPoints: 5000 }
  ];
  return levels.find(l => l.level === level) || levels[levels.length - 1];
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

module.exports = router;
