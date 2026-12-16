const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const { authMiddleware, vipMiddleware } = require('../middleware/auth');
const socialDataService = require('../services/socialDataService');
const realDataService = require('../services/realDataService');

router.get('/products/list', async (req, res) => {
  try {
    const currentRates = await realDataService.getCurrentRates();
    const products = currentRates.map(rate => ({
      id: rate.id,
      name: `${rate.bank_name} - ${rate.product_name}`,
      bank_name: rate.bank_name,
      product_name: rate.product_name,
      rate: rate.rate,
      type: 'current'
    }));

    res.json({
      code: 0,
      data: {
        products
      }
    });
  } catch (error) {
    console.error('获取产品列表错误:', error);
    res.json({
      code: -1,
      message: '获取产品列表失败'
    });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const userId = req.user?.id || 1;

    const [postCount] = await pool.query(
      'SELECT COUNT(*) as count FROM posts WHERE user_id = ?',
      [userId]
    );

    const [likeCount] = await pool.query(
      'SELECT COUNT(*) as count FROM post_likes WHERE user_id = ?',
      [userId]
    );

    const [followerCount] = await pool.query(
      'SELECT COUNT(*) as count FROM user_follows WHERE following_id = ?',
      [userId]
    );

    res.json({
      code: 0,
      data: {
        postCount: postCount[0].count,
        likeCount: likeCount[0].count,
        followerCount: followerCount[0].count
      }
    });
  } catch (error) {
    console.log('数据库查询失败，使用备用数据服务');
    console.error('获取统计数据错误:', error);
    const data = socialDataService.getStats();
    res.json({
      code: 0,
      data: data
    });
  }
});

router.get('/list', async (req, res) => {
  try {
    const { type, bankName, productId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT pc.*, u.nickname, u.avatar, u.is_vip
      FROM product_comments pc
      LEFT JOIN users u ON pc.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (type) {
      query += ' AND pc.type = ?';
      params.push(type);
    }

    if (bankName) {
      query += ' AND pc.bank_name = ?';
      params.push(bankName);
    }

    if (productId) {
      query += ' AND pc.product_id = ?';
      params.push(productId);
    }

    query += ' ORDER BY pc.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [comments] = await pool.query(query, params);

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM product_comments pc WHERE 1=1` +
      (type ? ' AND pc.type = ?' : '') +
      (bankName ? ' AND pc.bank_name = ?' : '') +
      (productId ? ' AND pc.product_id = ?' : ''),
      type ? (bankName ? (productId ? [type, bankName, productId] : [type, bankName]) : [type]) : []
    );

    res.json({
      code: 0,
      data: {
        comments,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取评论列表错误:', error);
    res.json({
      code: -1,
      message: '获取评论列表失败'
    });
  }
});

router.post('/create', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { type, bankName, productId, content, rating } = req.body;

    if (!type || !content) {
      return res.json({
        code: -1,
        message: '参数不完整'
      });
    }

    if (content.length > 500) {
      return res.json({
        code: -1,
        message: '评论内容不能超过500字'
      });
    }

    const [userInfo] = await pool.query(
      'SELECT is_vip FROM users WHERE id = ?',
      [userId]
    );

    const isVipComment = userInfo[0].is_vip ? 1 : 0;

    await pool.query(
      'INSERT INTO product_comments (user_id, type, bank_name, product_id, content, rating, is_vip_comment) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, type, bankName, productId, content, rating || 5, isVipComment]
    );

    await pool.query(
      'INSERT INTO point_records (user_id, points, type, description) VALUES (?, 5, ?, ?)',
      [userId, 'comment', '发表评论奖励']
    );

    await pool.query(
      'UPDATE user_points SET points = points + 5, total_points = total_points + 5 WHERE user_id = ?',
      [userId]
    );

    const [userComments] = await pool.query(
      'SELECT COUNT(*) as count FROM product_comments WHERE user_id = ?',
      [userId]
    );

    const commentCount = userComments[0].count;
    checkCommentAchievement(userId, commentCount);

    res.json({
      code: 0,
      message: '评论发布成功',
      data: {
        points: 5
      }
    });
  } catch (error) {
    console.error('创建评论错误:', error);
    res.json({
      code: -1,
      message: '创建评论失败'
    });
  }
});

router.put('/update/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const commentId = req.params.id;
    const { content, rating } = req.body;

    const [existing] = await pool.query(
      'SELECT * FROM product_comments WHERE id = ? AND user_id = ?',
      [commentId, userId]
    );

    if (existing.length === 0) {
      return res.json({
        code: -1,
        message: '评论不存在或无权修改'
      });
    }

    const updateFields = [];
    const updateValues = [];

    if (content !== undefined) {
      if (content.length > 500) {
        return res.json({
          code: -1,
          message: '评论内容不能超过500字'
        });
      }
      updateFields.push('content = ?');
      updateValues.push(content);
    }

    if (rating !== undefined) {
      updateFields.push('rating = ?');
      updateValues.push(rating);
    }

    if (updateFields.length === 0) {
      return res.json({
        code: -1,
        message: '没有要更新的字段'
      });
    }

    updateFields.push('updated_at = NOW()');
    updateValues.push(commentId, userId);

    await pool.query(
      `UPDATE product_comments SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
      updateValues
    );

    res.json({
      code: 0,
      message: '评论更新成功'
    });
  } catch (error) {
    console.error('更新评论错误:', error);
    res.json({
      code: -1,
      message: '更新评论失败'
    });
  }
});

router.delete('/delete/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const commentId = req.params.id;

    const [existing] = await pool.query(
      'SELECT * FROM product_comments WHERE id = ? AND user_id = ?',
      [commentId, userId]
    );

    if (existing.length === 0) {
      return res.json({
        code: -1,
        message: '评论不存在或无权删除'
      });
    }

    await pool.query(
      'DELETE FROM product_comments WHERE id = ? AND user_id = ?',
      [commentId, userId]
    );

    res.json({
      code: 0,
      message: '评论删除成功'
    });
  } catch (error) {
    console.error('删除评论错误:', error);
    res.json({
      code: -1,
      message: '删除评论失败'
    });
  }
});

router.post('/like/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const commentId = req.params.id;

    const [existing] = await pool.query(
      'SELECT * FROM product_comments WHERE id = ?',
      [commentId]
    );

    if (existing.length === 0) {
      return res.json({
        code: -1,
        message: '评论不存在'
      });
    }

    await pool.query(
      'UPDATE product_comments SET likes = likes + 1 WHERE id = ?',
      [commentId]
    );

    res.json({
      code: 0,
      message: '点赞成功'
    });
  } catch (error) {
    console.error('点赞评论错误:', error);
    res.json({
      code: -1,
      message: '点赞失败'
    });
  }
});

router.get('/my', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [comments] = await pool.query(
      'SELECT * FROM product_comments WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, parseInt(limit), offset]
    );

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM product_comments WHERE user_id = ?',
      [userId]
    );

    res.json({
      code: 0,
      data: {
        comments,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取我的评论错误:', error);
    res.json({
      code: -1,
      message: '获取我的评论失败'
    });
  }
});

router.post('/share', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { shareType, shareContent, platform } = req.body;

    if (!shareType) {
      return res.json({
        code: -1,
        message: '分享类型不能为空'
      });
    }

    const [userShares] = await pool.query(
      'SELECT COUNT(*) as count FROM share_records WHERE user_id = ? AND DATE(created_at) = CURDATE()',
      [userId]
    );

    if (userShares[0].count >= 5) {
      return res.json({
        code: -1,
        message: '今日分享次数已达上限'
      });
    }

    let points = 0;
    if (shareType === 'product') {
      points = 2;
    } else if (shareType === 'app') {
      points = 5;
    } else if (shareType === 'vip') {
      points = 10;
    }

    await pool.query(
      'INSERT INTO share_records (user_id, share_type, share_content, platform, points_earned) VALUES (?, ?, ?, ?, ?)',
      [userId, shareType, shareContent, platform, points]
    );

    await pool.query(
      'INSERT INTO point_records (user_id, points, type, description) VALUES (?, ?, ?, ?)',
      [userId, points, 'share', `分享${shareType}奖励`]
    );

    await pool.query(
      'UPDATE user_points SET points = points + ?, total_points = total_points + ? WHERE user_id = ?',
      [points, points, userId]
    );

    const [totalShares] = await pool.query(
      'SELECT COUNT(*) as count FROM share_records WHERE user_id = ?',
      [userId]
    );

    const shareCount = totalShares[0].count;
    checkShareAchievement(userId, shareCount);

    res.json({
      code: 0,
      message: '分享成功',
      data: {
        points
      }
    });
  } catch (error) {
    console.error('分享错误:', error);
    res.json({
      code: -1,
      message: '分享失败'
    });
  }
});

router.get('/share/history', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [records] = await pool.query(
      'SELECT * FROM share_records WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, parseInt(limit), offset]
    );

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM share_records WHERE user_id = ?',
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
    console.error('获取分享历史错误:', error);
    res.json({
      code: -1,
      message: '获取分享历史失败'
    });
  }
});

router.get('/posts', async (req, res) => {
  try {
    const { type, page = 1, limit = 5 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT p.*, u.nickname, u.avatar, u.is_vip,
        (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) as like_count,
        (SELECT COUNT(*) FROM post_comments WHERE post_id = p.id) as comment_count
      FROM posts p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.status = 'published'
    `;
    const params = [];

    if (type) {
      query += ' AND p.type = ?';
      params.push(type);
    }

    query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [posts] = await pool.query(query, params);

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM posts WHERE status = 'published'` +
      (type ? ' AND type = ?' : ''),
      type ? [type] : []
    );

    res.json({
      code: 0,
      data: {
        posts,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.log('数据库查询失败，使用备用数据服务');
    console.error('获取帖子列表错误:', error);
    const data = socialDataService.getPosts(req.query.type, req.query.page, req.query.limit);
    res.json({
      code: 0,
      data: data
    });
  }
});

router.get('/posts/:id', async (req, res) => {
  try {
    const postId = req.params.id;

    const [posts] = await pool.query(
      `SELECT p.*, u.nickname, u.avatar, u.is_vip,
        (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) as like_count,
        (SELECT COUNT(*) FROM post_comments WHERE post_id = p.id) as comment_count
      FROM posts p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.id = ? AND p.status = 'published'`,
      [postId]
    );

    if (posts.length === 0) {
      return res.json({
        code: -1,
        message: '帖子不存在'
      });
    }

    await pool.query(
      'UPDATE posts SET views = views + 1 WHERE id = ?',
      [postId]
    );

    res.json({
      code: 0,
      data: {
        post: posts[0]
      }
    });
  } catch (error) {
    console.log('数据库查询失败，使用备用数据服务');
    console.error('获取帖子详情错误:', error);
    const post = socialDataService.getPostById(req.params.id);
    if (post) {
      res.json({
        code: 0,
        data: {
          post: post
        }
      });
    } else {
      res.json({
        code: -1,
        message: '帖子不存在'
      });
    }
  }
});

router.post('/posts', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { content, images, type, productId, productType } = req.body;

    if (!content) {
      return res.json({
        code: -1,
        message: '内容不能为空'
      });
    }

    if (content.length > 1000) {
      return res.json({
        code: -1,
        message: '内容不能超过1000字'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO posts (user_id, content, images, type, product_id, product_type, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, content, images ? JSON.stringify(images) : null, type || 'normal', productId, productType, 'published']
    );

    await pool.query(
      'INSERT INTO point_records (user_id, points, type, description) VALUES (?, 10, ?, ?)',
      [userId, 'post', '发布帖子奖励']
    );

    await pool.query(
      'UPDATE user_points SET points = points + 10, total_points = total_points + 10 WHERE user_id = ?',
      [userId]
    );

    res.json({
      code: 0,
      message: '发布成功',
      data: {
        postId: result.insertId,
        points: 10
      }
    });
  } catch (error) {
    console.error('发布帖子错误:', error);
    res.json({
      code: -1,
      message: '发布帖子失败'
    });
  }
});

router.delete('/posts/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const postId = req.params.id;

    const [existing] = await pool.query(
      'SELECT * FROM posts WHERE id = ? AND user_id = ?',
      [postId, userId]
    );

    if (existing.length === 0) {
      return res.json({
        code: -1,
        message: '帖子不存在或无权删除'
      });
    }

    await pool.query(
      'UPDATE posts SET status = ? WHERE id = ?',
      ['deleted', postId]
    );

    res.json({
      code: 0,
      message: '删除成功'
    });
  } catch (error) {
    console.error('删除帖子错误:', error);
    res.json({
      code: -1,
      message: '删除帖子失败'
    });
  }
});

router.post('/posts/:id/like', authMiddleware, async (req, res) => {
  const userId = req.userId;
  const postId = req.params.id;

  try {
    const [existing] = await pool.query(
      'SELECT * FROM posts WHERE id = ?',
      [postId]
    );

    if (existing.length === 0) {
      return res.json({
        code: -1,
        message: '帖子不存在'
      });
    }

    const [liked] = await pool.query(
      'SELECT * FROM post_likes WHERE user_id = ? AND post_id = ?',
      [userId, postId]
    );

    if (liked.length > 0) {
      await pool.query(
        'DELETE FROM post_likes WHERE user_id = ? AND post_id = ?',
        [userId, postId]
      );

      await pool.query(
        'UPDATE posts SET likes = likes - 1 WHERE id = ?',
        [postId]
      );

      res.json({
        code: 0,
        message: '取消点赞成功',
        data: {
          liked: false
        }
      });
    } else {
      await pool.query(
        'INSERT INTO post_likes (user_id, post_id) VALUES (?, ?)',
        [userId, postId]
      );

      await pool.query(
        'UPDATE posts SET likes = likes + 1 WHERE id = ?',
        [postId]
      );

      res.json({
        code: 0,
        message: '点赞成功',
        data: {
          liked: true
        }
      });
    }
  } catch (error) {
    console.log('数据库查询失败，使用备用数据服务');
    console.error('点赞帖子错误:', error);
    const result = socialDataService.toggleLike(postId, req.userId);
    if (result) {
      res.json({
        code: 0,
        message: result.liked ? '点赞成功' : '取消点赞成功',
        data: result
      });
    } else {
      res.json({
        code: -1,
        message: '帖子不存在'
      });
    }
  }
});

router.get('/posts/:id/comments', async (req, res) => {
  try {
    const postId = req.params.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [comments] = await pool.query(
      `SELECT pc.*, u.nickname, u.avatar, u.is_vip,
        (SELECT nickname FROM users WHERE id = pc.reply_to_user_id) as reply_to_nickname
      FROM post_comments pc
      LEFT JOIN users u ON pc.user_id = u.id
      WHERE pc.post_id = ?
      ORDER BY pc.created_at ASC
      LIMIT ? OFFSET ?`,
      [postId, parseInt(limit), offset]
    );

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM post_comments WHERE post_id = ?',
      [postId]
    );

    res.json({
      code: 0,
      data: {
        comments,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.log('数据库查询失败，使用备用数据服务');
    console.error('获取评论列表错误:', error);
    const data = socialDataService.getPostComments(req.params.id, req.query.page, req.query.limit);
    res.json({
      code: 0,
      data: data
    });
  }
});

router.post('/posts/:id/comments', authMiddleware, async (req, res) => {
  const userId = req.userId;
  const postId = req.params.id;
  const { content, parentId, replyToUserId } = req.body;

  try {
    if (!content) {
      return res.json({
        code: -1,
        message: '评论内容不能为空'
      });
    }

    if (content.length > 500) {
      return res.json({
        code: -1,
        message: '评论内容不能超过500字'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO post_comments (user_id, post_id, content, parent_id, reply_to_user_id) VALUES (?, ?, ?, ?, ?)',
      [userId, postId, content, parentId || 0, replyToUserId || null]
    );

    await pool.query(
      'UPDATE posts SET comments = comments + 1 WHERE id = ?',
      [postId]
    );

    await pool.query(
      'INSERT INTO point_records (user_id, points, type, description) VALUES (?, 2, ?, ?)',
      [userId, 'comment', '发表评论奖励']
    );

    await pool.query(
      'UPDATE user_points SET points = points + 2, total_points = total_points + 2 WHERE user_id = ?',
      [userId]
    );

    res.json({
      code: 0,
      message: '评论成功',
      data: {
        commentId: result.insertId,
        points: 2
      }
    });
  } catch (error) {
    console.error('发表评论错误:', error);
    
    if (error.code === 'ECONNREFUSED' || error.code === 'PROTOCOL_CONNECTION_LOST') {
      console.log('数据库查询失败，使用备用数据服务');
      try {
        const result = socialDataService.addComment(postId, userId, content);
        if (result) {
          res.json({
            code: 0,
            message: '评论成功',
            data: {
              commentId: Date.now(),
              points: 2
            }
          });
        } else {
          res.json({
            code: -1,
            message: '帖子不存在'
          });
        }
      } catch (mockError) {
        console.error('备用数据服务错误:', mockError);
        res.json({
          code: -1,
          message: '发表评论失败'
        });
      }
    } else {
      res.json({
        code: -1,
        message: '发表评论失败'
      });
    }
  }
});

router.delete('/posts/:postId/comments/:commentId', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { postId, commentId } = req.params;

    const [existing] = await pool.query(
      'SELECT * FROM post_comments WHERE id = ? AND user_id = ?',
      [commentId, userId]
    );

    if (existing.length === 0) {
      return res.json({
        code: -1,
        message: '评论不存在或无权删除'
      });
    }

    await pool.query(
      'DELETE FROM post_comments WHERE id = ?',
      [commentId]
    );

    await pool.query(
      'UPDATE posts SET comments = comments - 1 WHERE id = ?',
      [postId]
    );

    res.json({
      code: 0,
      message: '删除成功'
    });
  } catch (error) {
    console.error('删除评论错误:', error);
    res.json({
      code: -1,
      message: '删除评论失败'
    });
  }
});

async function checkCommentAchievement(userId, count) {
  try {
    const [achievements] = await pool.query(
      'SELECT * FROM achievements WHERE condition_type = ? AND is_active = 1',
      ['comments_count']
    );

    for (const achievement of achievements) {
      if (count >= achievement.condition_value) {
        const [existing] = await pool.query(
          'SELECT * FROM user_achievements WHERE user_id = ? AND achievement_id = ?',
          [userId, achievement.id]
        );

        if (existing.length === 0) {
          await pool.query(
            'INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)',
            [userId, achievement.id]
          );

          await pool.query(
            'INSERT INTO point_records (user_id, points, type, description) VALUES (?, ?, ?, ?)',
            [userId, achievement.points_reward, 'achievement', `获得成就：${achievement.name}`]
          );

          await pool.query(
            'UPDATE user_points SET points = points + ?, total_points = total_points + ? WHERE user_id = ?',
            [achievement.points_reward, achievement.points_reward, userId]
          );
        }
      }
    }
  } catch (error) {
    console.error('检查评论成就错误:', error);
  }
}

async function checkShareAchievement(userId, count) {
  try {
    const [achievements] = await pool.query(
      'SELECT * FROM achievements WHERE condition_type = ? AND is_active = 1',
      ['shares_count']
    );

    for (const achievement of achievements) {
      if (count >= achievement.condition_value) {
        const [existing] = await pool.query(
          'SELECT * FROM user_achievements WHERE user_id = ? AND achievement_id = ?',
          [userId, achievement.id]
        );

        if (existing.length === 0) {
          await pool.query(
            'INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)',
            [userId, achievement.id]
          );

          await pool.query(
            'INSERT INTO point_records (user_id, points, type, description) VALUES (?, ?, ?, ?)',
            [userId, achievement.points_reward, 'achievement', `获得成就：${achievement.name}`]
          );

          await pool.query(
            'UPDATE user_points SET points = points + ?, total_points = total_points + ? WHERE user_id = ?',
            [achievement.points_reward, achievement.points_reward, userId]
          );
        }
      }
    }
  } catch (error) {
    console.error('检查分享成就错误:', error);
  }
}

module.exports = router;
