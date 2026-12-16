const express = require('express');
const router = express.Router();
const db = require('../utils/db');

router.get('/list', async (req, res) => {
  try {
    const { type, status, page = 1, pageSize = 10 } = req.query;
    const userId = req.user?.id;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (type) {
      whereClause += ' AND product_type = ?';
      params.push(type);
    }

    if (status) {
      whereClause += ' AND status = ?';
      params.push(status);
    }

    const offset = (page - 1) * pageSize;

    const [groups] = await db.query(`
      SELECT 
        g.*,
        (SELECT COUNT(*) FROM group_members WHERE group_id = g.id AND status = 'confirmed') as confirmed_members,
        CASE WHEN gm.id IS NOT NULL THEN 1 ELSE 0 END as has_joined,
        gm.status as join_status,
        (g.target_members - (SELECT COUNT(*) FROM group_members WHERE group_id = g.id AND status = 'confirmed')) as remaining_spots
      FROM independent_groups g
      LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.user_id = ?
      ${whereClause}
      ORDER BY g.created_at DESC
      LIMIT ? OFFSET ?
    `, [userId || 0, ...params, parseInt(pageSize), offset]);

    const [countResult] = await db.query(`
      SELECT COUNT(*) as total FROM independent_groups g ${whereClause}
    `, params);

    res.json({
      code: 0,
      data: {
        list: groups,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取独立团列表失败:', error);
    res.json({
      code: -1,
      message: '获取独立团列表失败'
    });
  }
});

router.get('/detail', async (req, res) => {
  try {
    const { id } = req.query;
    const userId = req.user?.id;

    const [groups] = await db.query(`
      SELECT 
        g.*,
        (SELECT COUNT(*) FROM group_members WHERE group_id = g.id AND status = 'confirmed') as confirmed_members,
        CASE WHEN gm.id IS NOT NULL THEN 1 ELSE 0 END as has_joined,
        gm.status as join_status,
        gm.amount as join_amount,
        (g.target_members - (SELECT COUNT(*) FROM group_members WHERE group_id = g.id AND status = 'confirmed')) as remaining_spots
      FROM independent_groups g
      LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.user_id = ?
      WHERE g.id = ?
    `, [userId || 0, id]);

    if (groups.length === 0) {
      return res.json({
        code: -1,
        message: '独立团不存在'
      });
    }

    const [members] = await db.query(`
      SELECT 
        gm.*,
        u.username,
        u.vip_level,
        u.avatar
      FROM group_members gm
      JOIN users u ON gm.user_id = u.id
      WHERE gm.group_id = ? AND gm.status = 'confirmed'
      ORDER BY gm.join_time ASC
      LIMIT 10
    `, [id]);

    res.json({
      code: 0,
      data: {
        ...groups[0],
        members: members
      }
    });
  } catch (error) {
    console.error('获取独立团详情失败:', error);
    res.json({
      code: -1,
      message: '获取独立团详情失败'
    });
  }
});

router.post('/join', async (req, res) => {
  try {
    const { groupId, amount } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        code: -1,
        message: '请先登录'
      });
    }

    if (!groupId || !amount) {
      return res.json({
        code: -1,
        message: '参数不完整'
      });
    }

    const [groups] = await db.query(
      'SELECT * FROM independent_groups WHERE id = ?',
      [groupId]
    );

    if (groups.length === 0) {
      return res.json({
        code: -1,
        message: '独立团不存在'
      });
    }

    const group = groups[0];

    if (group.status !== 'recruiting') {
      return res.json({
        code: -1,
        message: '该独立团不在招募中'
      });
    }

    const [user] = await db.query(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    if (user.length === 0 || user[0].vip_level < group.min_vip_level) {
      return res.json({
        code: -1,
        message: `需要VIP${group.min_vip_level}及以上等级才能加入`
      });
    }

    if (parseFloat(amount) < parseFloat(group.min_amount)) {
      return res.json({
        code: -1,
        message: `最低存款金额为${group.min_amount}元`
      });
    }

    if (parseFloat(amount) > parseFloat(group.max_amount)) {
      return res.json({
        code: -1,
        message: `最高存款金额为${group.max_amount}元`
      });
    }

    const [existing] = await db.query(
      'SELECT * FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    if (existing.length > 0) {
      return res.json({
        code: -1,
        message: '您已经加入过该独立团'
      });
    }

    const [memberCount] = await db.query(
      'SELECT COUNT(*) as count FROM group_members WHERE group_id = ? AND status = "confirmed"',
      [groupId]
    );

    if (memberCount[0].count >= group.target_members) {
      return res.json({
        code: -1,
        message: '该独立团已满员'
      });
    }

    await db.query(
      'INSERT INTO group_members (group_id, user_id, amount, status) VALUES (?, ?, ?, ?)',
      [groupId, userId, amount, 'pending']
    );

    res.json({
      code: 0,
      message: '申请加入成功，请等待确认'
    });
  } catch (error) {
    console.error('加入独立团失败:', error);
    res.json({
      code: -1,
      message: '加入独立团失败'
    });
  }
});

router.post('/cancel', async (req, res) => {
  try {
    const { groupId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        code: -1,
        message: '请先登录'
      });
    }

    const [result] = await db.query(
      'UPDATE group_members SET status = "cancelled" WHERE group_id = ? AND user_id = ?',
      [groupId, userId]
    );

    if (result.affectedRows === 0) {
      return res.json({
        code: -1,
        message: '取消失败'
      });
    }

    res.json({
      code: 0,
      message: '已取消加入'
    });
  } catch (error) {
    console.error('取消加入失败:', error);
    res.json({
      code: -1,
      message: '取消加入失败'
    });
  }
});

router.get('/my-groups', async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        code: -1,
        message: '请先登录'
      });
    }

    const [groups] = await db.query(`
      SELECT 
        g.*,
        gm.amount as join_amount,
        gm.status as join_status,
        gm.join_time,
        (SELECT COUNT(*) FROM group_members WHERE group_id = g.id AND status = 'confirmed') as confirmed_members
      FROM group_members gm
      JOIN independent_groups g ON gm.group_id = g.id
      WHERE gm.user_id = ?
      ORDER BY gm.join_time DESC
    `, [userId]);

    res.json({
      code: 0,
      data: groups
    });
  } catch (error) {
    console.error('获取我的独立团失败:', error);
    res.json({
      code: -1,
      message: '获取我的独立团失败'
    });
  }
});

module.exports = router;
