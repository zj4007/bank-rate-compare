const express = require('express');
const router = express.Router();
const axios = require('axios');
const { generateToken } = require('../utils/jwt');
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/db');

router.post('/login', async (req, res) => {
  try {
    const { code } = req.body;

    const wxResponse = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
      params: {
        appid: process.env.WX_APP_ID,
        secret: process.env.WX_APP_SECRET,
        js_code: code,
        grant_type: 'authorization_code'
      }
    });

    const { openid, session_key, errcode, errmsg } = wxResponse.data;

    if (errcode) {
      return res.json({
        code: -1,
        message: errmsg || '微信登录失败'
      });
    }

    const [users] = await pool.query(
      'SELECT * FROM users WHERE openid = ?',
      [openid]
    );

    let user;
    if (users.length === 0) {
      const [result] = await pool.query(
        'INSERT INTO users (openid, session_key) VALUES (?, ?)',
        [openid, session_key]
      );
      
      const [newUsers] = await pool.query(
        'SELECT * FROM users WHERE id = ?',
        [result.insertId]
      );
      user = newUsers[0];
    } else {
      user = users[0];
      await pool.query(
        'UPDATE users SET session_key = ?, last_login = NOW() WHERE id = ?',
        [session_key, user.id]
      );
    }

    const token = generateToken({ userId: user.id, openid: user.openid });

    res.json({
      code: 0,
      message: '登录成功',
      data: {
        token,
        userInfo: {
          id: user.id,
          openid: user.openid,
          nickname: user.nickname,
          avatar: user.avatar,
          phone: user.phone,
          isVip: user.is_vip,
          vipExpireAt: user.vip_expire_at
        }
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.json({
      code: -1,
      message: '登录失败，请稍后重试'
    });
  }
});

router.post('/update-profile', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { nickname, avatar, phone } = req.body;

    await pool.query(
      'UPDATE users SET nickname = ?, avatar = ?, phone = ? WHERE id = ?',
      [nickname, avatar, phone, userId]
    );

    res.json({
      code: 0,
      message: '更新成功'
    });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.json({
      code: -1,
      message: '更新失败'
    });
  }
});

router.get('/check-auth', authMiddleware, async (req, res) => {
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
    console.error('检查认证状态错误:', error);
    res.json({
      code: -1,
      message: '检查失败'
    });
  }
});

module.exports = router;
