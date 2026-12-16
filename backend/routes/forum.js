const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const { authMiddleware } = require('../middleware/auth');

// Forum categories routes
router.get('/categories', async (req, res) => {
  try {
    const [categories] = await pool.query(
      'SELECT * FROM forum_categories WHERE status = ? ORDER BY sort_order DESC, created_at DESC',
      ['active']
    );
    res.json({
      code: 0,
      data: {
        categories
      }
    });
  } catch (error) {
    console.error('获取论坛分类失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// Forum posts routes
router.get('/posts', async (req, res) => {
  try {
    const { category_id, type, page = 1, limit = 10, sort = 'latest' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT p.*, u.nickname, u.avatar, u.is_vip
      FROM forum_posts p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.status = 'published'
    `;
    const params = [];

    if (category_id) {
      query += ' AND p.category_id = ?';
      params.push(category_id);
    }

    if (type) {
      query += ' AND p.type = ?';
      params.push(type);
    }

    // Sorting logic
    switch (sort) {
      case 'hot':
        query += ' ORDER BY p.is_top DESC, p.like_count DESC, p.comment_count DESC, p.created_at DESC';
        break;
      case 'latest':
      default:
        query += ' ORDER BY p.is_top DESC, p.created_at DESC';
        break;
    }

    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [posts] = await pool.query(query, params);

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM forum_posts WHERE status = 'published'` +
      (category_id ? ' AND category_id = ?' : '') +
      (type ? ' AND type = ?' : ''),
      category_id ? [...(type ? [category_id, type] : [category_id])] : (type ? [type] : [])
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
    console.error('获取论坛帖子失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

router.get('/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Update view count
    await pool.query('UPDATE forum_posts SET view_count = view_count + 1 WHERE id = ?', [id]);

    const [posts] = await pool.query(
      `SELECT p.*, u.nickname, u.avatar, u.is_vip
       FROM forum_posts p
       LEFT JOIN users u ON p.user_id = u.id
       WHERE p.id = ? AND p.status = 'published'`,
      [id]
    );

    if (posts.length === 0) {
      return res.json({
        code: 404,
        message: '帖子不存在'
      });
    }

    const post = posts[0];

    // Get comments
    const [comments] = await pool.query(
      `SELECT c.*, u.nickname, u.avatar, u.is_vip
       FROM forum_comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.post_id = ? AND c.status = 'published'
       ORDER BY c.created_at ASC`,
      [id]
    );

    res.json({
      code: 0,
      data: {
        post,
        comments
      }
    });
  } catch (error) {
    console.error('获取帖子详情失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

router.post('/posts', authMiddleware, async (req, res) => {
  try {
    const { title, content, category_id, tags, cover_image, type } = req.body;
    const user_id = req.user.id;

    const [result] = await pool.query(
      `INSERT INTO forum_posts 
       (user_id, title, content, category_id, tags, cover_image, type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [user_id, title, content, category_id, tags, cover_image, type || 'normal']
    );

    // Update category post count
    if (category_id) {
      await pool.query(
        'UPDATE forum_categories SET post_count = post_count + 1 WHERE id = ?',
        [category_id]
      );
    }

    res.json({
      code: 0,
      data: {
        post_id: result.insertId
      }
    });
  } catch (error) {
    console.error('创建帖子失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

router.put('/posts/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, category_id, tags, cover_image, type, status } = req.body;
    const user_id = req.user.id;

    // Check if user owns the post
    const [posts] = await pool.query('SELECT user_id FROM forum_posts WHERE id = ?', [id]);
    if (posts.length === 0) {
      return res.json({
        code: 404,
        message: '帖子不存在'
      });
    }

    if (posts[0].user_id !== user_id) {
      return res.json({
        code: 403,
        message: '无权修改此帖子'
      });
    }

    await pool.query(
      `UPDATE forum_posts 
       SET title = ?, content = ?, category_id = ?, tags = ?, cover_image = ?, type = ?, status = ?
       WHERE id = ?`,
      [title, content, category_id, tags, cover_image, type, status, id]
    );

    res.json({
      code: 0,
      message: '帖子更新成功'
    });
  } catch (error) {
    console.error('更新帖子失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

router.delete('/posts/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    // Check if user owns the post
    const [posts] = await pool.query('SELECT user_id, category_id FROM forum_posts WHERE id = ?', [id]);
    if (posts.length === 0) {
      return res.json({
        code: 404,
        message: '帖子不存在'
      });
    }

    if (posts[0].user_id !== user_id) {
      return res.json({
        code: 403,
        message: '无权删除此帖子'
      });
    }

    // Update category post count
    if (posts[0].category_id) {
      await pool.query(
        'UPDATE forum_categories SET post_count = post_count - 1 WHERE id = ?',
        [posts[0].category_id]
      );
    }

    await pool.query('DELETE FROM forum_posts WHERE id = ?', [id]);

    res.json({
      code: 0,
      message: '帖子删除成功'
    });
  } catch (error) {
    console.error('删除帖子失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// Post likes
router.post('/posts/:id/like', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    // Check if already liked
    const [existingLikes] = await pool.query(
      'SELECT * FROM forum_post_likes WHERE post_id = ? AND user_id = ?',
      [id, user_id]
    );

    if (existingLikes.length > 0) {
      // Unlike
      await pool.query('DELETE FROM forum_post_likes WHERE post_id = ? AND user_id = ?', [id, user_id]);
      await pool.query('UPDATE forum_posts SET like_count = like_count - 1 WHERE id = ?', [id]);
      
      return res.json({
        code: 0,
        data: {
          liked: false
        }
      });
    }

    // Like
    await pool.query('INSERT INTO forum_post_likes (post_id, user_id) VALUES (?, ?)', [id, user_id]);
    await pool.query('UPDATE forum_posts SET like_count = like_count + 1 WHERE id = ?', [id]);

    res.json({
      code: 0,
      data: {
        liked: true
      }
    });
  } catch (error) {
    console.error('点赞操作失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// Post shares
router.post('/posts/:id/share', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query('UPDATE forum_posts SET share_count = share_count + 1 WHERE id = ?', [id]);

    res.json({
      code: 0,
      message: '分享成功'
    });
  } catch (error) {
    console.error('分享操作失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// Comments routes
router.post('/posts/:id/comments', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { content, parent_id } = req.body;
    const user_id = req.user.id;

    // Create comment
    const [result] = await pool.query(
      'INSERT INTO forum_comments (post_id, user_id, content, parent_id) VALUES (?, ?, ?, ?)',
      [id, user_id, content, parent_id]
    );

    // Update post comment count
    await pool.query('UPDATE forum_posts SET comment_count = comment_count + 1 WHERE id = ?', [id]);

    // Get the created comment
    const [comments] = await pool.query(
      'SELECT c.*, u.nickname, u.avatar, u.is_vip FROM forum_comments c LEFT JOIN users u ON c.user_id = u.id WHERE c.id = ?',
      [result.insertId]
    );

    res.json({
      code: 0,
      data: {
        comment: comments[0]
      }
    });
  } catch (error) {
    console.error('创建评论失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

router.delete('/comments/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    // Check if user owns the comment
    const [comments] = await pool.query('SELECT user_id, post_id FROM forum_comments WHERE id = ?', [id]);
    if (comments.length === 0) {
      return res.json({
        code: 404,
        message: '评论不存在'
      });
    }

    if (comments[0].user_id !== user_id) {
      return res.json({
        code: 403,
        message: '无权删除此评论'
      });
    }

    // Update post comment count
    await pool.query('UPDATE forum_posts SET comment_count = comment_count - 1 WHERE id = ?', [comments[0].post_id]);

    await pool.query('DELETE FROM forum_comments WHERE id = ?', [id]);

    res.json({
      code: 0,
      message: '评论删除成功'
    });
  } catch (error) {
    console.error('删除评论失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// Comment likes
router.post('/comments/:id/like', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    // Check if already liked
    const [existingLikes] = await pool.query(
      'SELECT * FROM forum_comment_likes WHERE comment_id = ? AND user_id = ?',
      [id, user_id]
    );

    if (existingLikes.length > 0) {
      // Unlike
      await pool.query('DELETE FROM forum_comment_likes WHERE comment_id = ? AND user_id = ?', [id, user_id]);
      await pool.query('UPDATE forum_comments SET like_count = like_count - 1 WHERE id = ?', [id]);
      
      return res.json({
        code: 0,
        data: {
          liked: false
        }
      });
    }

    // Like
    await pool.query('INSERT INTO forum_comment_likes (comment_id, user_id) VALUES (?, ?)', [id, user_id]);
    await pool.query('UPDATE forum_comments SET like_count = like_count + 1 WHERE id = ?', [id]);

    res.json({
      code: 0,
      data: {
        liked: true
      }
    });
  } catch (error) {
    console.error('评论点赞失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// Reports routes
router.post('/posts/:id/report', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const user_id = req.user.id;

    await pool.query(
      'INSERT INTO forum_post_reports (post_id, user_id, reason) VALUES (?, ?, ?)',
      [id, user_id, reason]
    );

    res.json({
      code: 0,
      message: '举报成功'
    });
  } catch (error) {
    console.error('举报帖子失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

router.post('/comments/:id/report', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const user_id = req.user.id;

    await pool.query(
      'INSERT INTO forum_comment_reports (comment_id, user_id, reason) VALUES (?, ?, ?)',
      [id, user_id, reason]
    );

    res.json({
      code: 0,
      message: '举报成功'
    });
  } catch (error) {
    console.error('举报评论失败:', error);
    res.json({
      code: 500,
      message: '服务器错误'
    });
  }
});

module.exports = router;
