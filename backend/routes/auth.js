const express = require('express');
const router = express.Router();
const axios = require('axios');
const { generateToken } = require('../utils/jwt');
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/db');

router.post('/login', async (req, res) => {
  try {
    const { code, nickname, avatar } = req.body;
    console.log('[login] code=', code ? code.substring(0, 20) + '...' : '(空)', 'nickname=', nickname, 'avatar=', avatar);

    let openid;
    const appSecret = process.env.WX_APP_SECRET;

    if (appSecret) {
      const wxResponse = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
        params: {
          appid: process.env.WX_APP_ID,
          secret: appSecret,
          js_code: code,
          grant_type: 'authorization_code'
        },
        timeout: 8000
      });
      const wxData = wxResponse.data;
      if (wxData.errcode) {
        return res.json({ code: -1, message: `微信登录失败(${wxData.errcode})` });
      }
      openid = wxData.openid;
    } else {
      openid = `dev_${code}`;
    }

    const [users] = await pool.query('SELECT * FROM users WHERE openid = ?', [openid]);
    let user;

    if (users.length === 0) {
      const [result] = await pool.query(
        'INSERT INTO users (openid, nickname, avatar_url) VALUES (?, ?, ?)',
        [openid, nickname || null, avatar || null]
      );
      const [newUsers] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
      user = newUsers[0];
    } else {
      user = users[0];
      const updates = [];
      const values = [];
      if (nickname) { updates.push('nickname = ?'); values.push(nickname); }
      if (avatar) { updates.push('avatar_url = ?'); values.push(avatar); }
      if (updates.length > 0) {
        values.push(user.id);
        await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
        const [fresh] = await pool.query('SELECT * FROM users WHERE id = ?', [user.id]);
        if (fresh.length > 0) user = fresh[0];
      }
    }

    console.log('[login] OK returning nickname=', user.nickname, 'avatar_url=', user.avatar_url);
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
          avatar: user.avatar_url,
          isVip: !!user.is_vip,
          vipExpireAt: user.vip_expire_time
        }
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.json({ code: -1, message: '登录失败，请稍后重试' });
  }
});

router.post('/update-profile', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { nickname, avatar } = req.body;
    await pool.query(
      'UPDATE users SET nickname = ?, avatar_url = ? WHERE id = ?',
      [nickname, avatar, userId]
    );
    res.json({ code: 0, message: '更新成功' });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.json({ code: -1, message: '更新失败' });
  }
});

router.get('/check-auth', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const [users] = await pool.query(
      'SELECT id, openid, nickname, avatar_url, is_vip, vip_expire_time, created_at FROM users WHERE id = ?',
      [userId]
    );
    if (users.length === 0) {
      return res.json({ code: -1, message: '用户不存在' });
    }
    const u = users[0];
    res.json({
      code: 0,
      data: {
        id: u.id,
        openid: u.openid,
        nickname: u.nickname,
        avatar: u.avatar_url,
        isVip: !!u.is_vip,
        vipExpireAt: u.vip_expire_time,
        createdAt: u.created_at
      }
    });
  } catch (error) {
    console.error('检查认证状态错误:', error);
    res.json({ code: -1, message: '检查失败' });
  }
});

module.exports = router;
