const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const { authMiddleware } = require('../middleware/auth');

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;

    const [users] = await pool.query(
      'SELECT id, nickname, avatar, phone, is_vip, vip_expire_at, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.json({
        code: -1,
        message: '用户不存在'
      });
    }

    res.json({
      code: 0,
      data: users[0]
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.json({
      code: -1,
      message: '获取用户信息失败'
    });
  }
});

router.post('/favorite', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { type, bankName, productId } = req.body;

    const [existing] = await pool.query(
      'SELECT id FROM favorites WHERE user_id = ? AND type = ? AND product_id = ?',
      [userId, type, productId]
    );

    if (existing.length > 0) {
      await pool.query(
        'DELETE FROM favorites WHERE id = ?',
        [existing[0].id]
      );
      return res.json({
        code: 0,
        message: '取消收藏成功',
        data: { isFavorite: false }
      });
    } else {
      await pool.query(
        'INSERT INTO favorites (user_id, type, bank_name, product_id) VALUES (?, ?, ?, ?)',
        [userId, type, bankName, productId]
      );
      return res.json({
        code: 0,
        message: '收藏成功',
        data: { isFavorite: true }
      });
    }
  } catch (error) {
    console.error('收藏操作错误:', error);
    res.json({
      code: -1,
      message: '操作失败'
    });
  }
});

router.get('/favorites', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { type } = req.query;

    let query = 'SELECT * FROM favorites WHERE user_id = ?';
    const params = [userId];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, params);

    res.json({
      code: 0,
      data: rows
    });
  } catch (error) {
    console.error('获取收藏列表错误:', error);
    res.json({
      code: -1,
      message: '获取收藏列表失败'
    });
  }
});

module.exports = router;
