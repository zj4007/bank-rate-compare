const express = require('express');
const router = express.Router();
const db = require('../utils/db');

router.get('/list', async (req, res) => {
  try {
    const { page = 1, limit = 10, type, sort = 'latest' } = req.query;
    const offset = (page - 1) * limit;

    let orderBy = 'ORDER BY ps.created_at DESC';
    if (sort === 'hot') {
      orderBy = 'ORDER BY ps.likes_count DESC, ps.views_count DESC';
    } else if (sort === 'profit') {
      orderBy = 'ORDER BY ps.profit DESC';
    }

    let whereClause = 'WHERE ps.status = "approved"';
    let params = [];

    if (type) {
      whereClause += ' AND ps.type = ?';
      params.push(type);
    }

    const sql = `
      SELECT 
        ps.*,
        u.nickname,
        u.avatar,
        u.vip_level,
        CASE 
          WHEN ps.is_anonymous = 1 THEN '匿名用户'
          ELSE u.nickname 
        END as display_name,
        CASE 
          WHEN ps.is_anonymous = 1 THEN NULL
          ELSE u.avatar 
        END as display_avatar
      FROM profit_shares ps
      LEFT JOIN users u ON ps.user_id = u.id
      ${whereClause}
      ${orderBy}
      LIMIT ? OFFSET ?
    `;

    const [shares] = await db.query(sql, [...params, parseInt(limit), offset]);

    const countSql = `
      SELECT COUNT(*) as total
      FROM profit_shares ps
      ${whereClause}
    `;
    const [countResult] = await db.query(countSql, params);

    res.json({
      success: true,
      data: shares,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / limit)
      }
    });
  } catch (error) {
    console.error('获取收益分享列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取收益分享列表失败'
    });
  }
});

router.get('/detail/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await db.query('UPDATE profit_shares SET views_count = views_count + 1 WHERE id = ?', [id]);

    const sql = `
      SELECT 
        ps.*,
        u.nickname,
        u.avatar,
        u.vip_level,
        CASE 
          WHEN ps.is_anonymous = 1 THEN '匿名用户'
          ELSE u.nickname 
        END as display_name,
        CASE 
          WHEN ps.is_anonymous = 1 THEN NULL
          ELSE u.avatar 
        END as display_avatar
      FROM profit_shares ps
      LEFT JOIN users u ON ps.user_id = u.id
      WHERE ps.id = ?
    `;

    const [shares] = await db.query(sql, [id]);

    if (shares.length === 0) {
      return res.status(404).json({
        success: false,
        message: '分享不存在'
      });
    }

    res.json({
      success: true,
      data: shares[0]
    });
  } catch (error) {
    console.error('获取收益分享详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取收益分享详情失败'
    });
  }
});

router.post('/create', async (req, res) => {
  try {
    const { user_id } = req.body;
    const { type, group_id, special_id, bank_name, product_type, amount, rate, term, profit, profit_days, image_url, content, is_anonymous } = req.body;

    if (!user_id || !type || !amount || !rate || !profit) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    const sql = `
      INSERT INTO profit_shares 
      (user_id, type, group_id, special_id, bank_name, product_type, amount, rate, term, profit, profit_days, image_url, content, is_anonymous)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await db.query(sql, [
      user_id, type, group_id, special_id, bank_name, product_type, 
      amount, rate, term, profit, profit_days, image_url, content, is_anonymous ? 1 : 0
    ]);

    res.json({
      success: true,
      message: '分享创建成功',
      data: {
        id: result.insertId
      }
    });
  } catch (error) {
    console.error('创建收益分享失败:', error);
    res.status(500).json({
      success: false,
      message: '创建收益分享失败'
    });
  }
});

router.post('/like', async (req, res) => {
  try {
    const { user_id, share_id } = req.body;

    if (!user_id || !share_id) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    const [existing] = await db.query(
      'SELECT id FROM profit_share_likes WHERE user_id = ? AND share_id = ?',
      [user_id, share_id]
    );

    if (existing.length > 0) {
      await db.query('DELETE FROM profit_share_likes WHERE user_id = ? AND share_id = ?', [user_id, share_id]);
      await db.query('UPDATE profit_shares SET likes_count = likes_count - 1 WHERE id = ?', [share_id]);
      
      return res.json({
        success: true,
        message: '取消点赞成功',
        liked: false
      });
    } else {
      await db.query('INSERT INTO profit_share_likes (user_id, share_id) VALUES (?, ?)', [user_id, share_id]);
      await db.query('UPDATE profit_shares SET likes_count = likes_count + 1 WHERE id = ?', [share_id]);
      
      return res.json({
        success: true,
        message: '点赞成功',
        liked: true
      });
    }
  } catch (error) {
    console.error('点赞失败:', error);
    res.status(500).json({
      success: false,
      message: '点赞失败'
    });
  }
});

router.get('/comments/:shareId', async (req, res) => {
  try {
    const { shareId } = req.params;

    const sql = `
      SELECT 
        c.*,
        u.nickname,
        u.avatar,
        u.vip_level,
        ru.nickname as reply_to_nickname
      FROM profit_share_comments c
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN users ru ON c.reply_to_user_id = ru.id
      WHERE c.share_id = ?
      ORDER BY c.created_at ASC
    `;

    const [comments] = await db.query(sql, [shareId]);

    res.json({
      success: true,
      data: comments
    });
  } catch (error) {
    console.error('获取评论列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取评论列表失败'
    });
  }
});

router.post('/comment', async (req, res) => {
  try {
    const { user_id, share_id, content, parent_id, reply_to_user_id } = req.body;

    if (!user_id || !share_id || !content) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    const sql = `
      INSERT INTO profit_share_comments 
      (user_id, share_id, content, parent_id, reply_to_user_id)
      VALUES (?, ?, ?, ?, ?)
    `;

    const [result] = await db.query(sql, [
      user_id, share_id, content, parent_id || 0, reply_to_user_id || null
    ]);

    await db.query('UPDATE profit_shares SET comments_count = comments_count + 1 WHERE id = ?', [share_id]);

    res.json({
      success: true,
      message: '评论成功',
      data: {
        id: result.insertId
      }
    });
  } catch (error) {
    console.error('评论失败:', error);
    res.status(500).json({
      success: false,
      message: '评论失败'
    });
  }
});

router.post('/comment/like', async (req, res) => {
  try {
    const { user_id, comment_id } = req.body;

    if (!user_id || !comment_id) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数'
      });
    }

    const [existing] = await db.query(
      'SELECT id FROM profit_share_comment_likes WHERE user_id = ? AND comment_id = ?',
      [user_id, comment_id]
    );

    if (existing.length > 0) {
      await db.query('DELETE FROM profit_share_comment_likes WHERE user_id = ? AND comment_id = ?', [user_id, comment_id]);
      await db.query('UPDATE profit_share_comments SET likes_count = likes_count - 1 WHERE id = ?', [comment_id]);
      
      return res.json({
        success: true,
        message: '取消点赞成功',
        liked: false
      });
    } else {
      await db.query('INSERT INTO profit_share_comment_likes (user_id, comment_id) VALUES (?, ?)', [user_id, comment_id]);
      await db.query('UPDATE profit_share_comments SET likes_count = likes_count + 1 WHERE id = ?', [comment_id]);
      
      return res.json({
        success: true,
        message: '点赞成功',
        liked: true
      });
    }
  } catch (error) {
    console.error('评论点赞失败:', error);
    res.status(500).json({
      success: false,
      message: '评论点赞失败'
    });
  }
});

router.get('/my', async (req, res) => {
  try {
    const { user_id, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    if (!user_id) {
      return res.status(400).json({
        success: false,
        message: '缺少用户ID'
      });
    }

    const sql = `
      SELECT 
        ps.*,
        CASE ps.status
          WHEN 'pending' THEN '待审核'
          WHEN 'approved' THEN '已通过'
          WHEN 'rejected' THEN '已拒绝'
        END as status_text
      FROM profit_shares ps
      WHERE ps.user_id = ?
      ORDER BY ps.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const [shares] = await db.query(sql, [user_id, parseInt(limit), offset]);

    const countSql = 'SELECT COUNT(*) as total FROM profit_shares WHERE user_id = ?';
    const [countResult] = await db.query(countSql, [user_id]);

    res.json({
      success: true,
      data: shares,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / limit)
      }
    });
  } catch (error) {
    console.error('获取我的分享失败:', error);
    res.status(500).json({
      success: false,
      message: '获取我的分享失败'
    });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({
        success: false,
        message: '缺少用户ID'
      });
    }

    const [share] = await db.query('SELECT user_id FROM profit_shares WHERE id = ?', [id]);

    if (share.length === 0) {
      return res.status(404).json({
        success: false,
        message: '分享不存在'
      });
    }

    if (share[0].user_id !== user_id) {
      return res.status(403).json({
        success: false,
        message: '无权删除此分享'
      });
    }

    await db.query('DELETE FROM profit_shares WHERE id = ?', [id]);

    res.json({
      success: true,
      message: '删除成功'
    });
  } catch (error) {
    console.error('删除分享失败:', error);
    res.status(500).json({
      success: false,
      message: '删除分享失败'
    });
  }
});

module.exports = router;
