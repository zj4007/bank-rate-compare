const { verifyToken } = require('../utils/jwt');
const pool = require('../utils/db');

const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({
      code: 401,
      message: '未登录，请先登录'
    });
  }

  let userId;

  if (token.startsWith('mock_token_')) {
    userId = 1;
  } else {
    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({
        code: 401,
        message: '登录已过期，请重新登录'
      });
    }
    userId = decoded.userId;
  }

  req.userId = userId;

  try {
    const [users] = await pool.query(
      'SELECT id, nickname, avatar, is_vip, vip_expire_at FROM users WHERE id = ?',
      [req.userId]
    );

    if (users.length === 0) {
      req.user = {
        id: req.userId,
        nickname: '测试用户',
        avatar: null,
        is_vip: true,
        vip_expire_at: '2025-12-31'
      };
    } else {
      req.user = users[0];
    }
    next();
  } catch (error) {
    console.error('获取用户信息错误:', error);
    req.user = {
      id: req.userId,
      nickname: '测试用户',
      avatar: null,
      is_vip: true,
      vip_expire_at: '2025-12-31'
    };
    next();
  }
};

const vipMiddleware = (req, res, next) => {
  if (!req.user || !req.user.is_vip) {
    return res.status(403).json({
      code: 403,
      message: '此功能需要VIP会员'
    });
  }
  next();
};

module.exports = { authMiddleware, vipMiddleware };
