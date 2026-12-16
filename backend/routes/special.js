const express = require('express');
const router = express.Router();
const db = require('../utils/db');

router.post('/apply', async (req, res) => {
  try {
    const { productType, amount, term, bankPreference, rateExpectation, otherRequirements } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        code: -1,
        message: '请先登录'
      });
    }

    if (!productType || !amount) {
      return res.json({
        code: -1,
        message: '参数不完整'
      });
    }

    const [user] = await db.query(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    if (user.length === 0 || user[0].vip_level < 3) {
      return res.json({
        code: -1,
        message: '需要VIP3及以上等级才能申请特种兵服务'
      });
    }

    const [existing] = await db.query(
      'SELECT * FROM special_forces_applications WHERE user_id = ? AND status IN ("pending", "reviewing", "negotiating")',
      [userId]
    );

    if (existing.length > 0) {
      return res.json({
        code: -1,
        message: '您有待处理的申请，请等待处理完成后再申请'
      });
    }

    await db.query(
      `INSERT INTO special_forces_applications 
      (user_id, product_type, amount, term, bank_preference, rate_expectation, other_requirements, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, productType, amount, term, bankPreference, rateExpectation, otherRequirements, 'pending']
    );

    res.json({
      code: 0,
      message: '申请提交成功，我们会尽快为您对接银行'
    });
  } catch (error) {
    console.error('提交特种兵申请失败:', error);
    res.json({
      code: -1,
      message: '提交申请失败'
    });
  }
});

router.get('/list', async (req, res) => {
  try {
    const { status, page = 1, pageSize = 10 } = req.query;
    const userId = req.user?.id;

    let whereClause = 'WHERE user_id = ?';
    const params = [userId];

    if (status) {
      whereClause += ' AND status = ?';
      params.push(status);
    }

    const offset = (page - 1) * pageSize;

    const [applications] = await db.query(`
      SELECT 
        sfa.*,
        u.username,
        u.vip_level,
        u.avatar,
        (SELECT COUNT(*) FROM special_forces_solutions WHERE application_id = sfa.id) as solution_count
      FROM special_forces_applications sfa
      JOIN users u ON sfa.user_id = u.id
      ${whereClause}
      ORDER BY sfa.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(pageSize), offset]);

    const [countResult] = await db.query(`
      SELECT COUNT(*) as total FROM special_forces_applications ${whereClause}
    `, params);

    res.json({
      code: 0,
      data: {
        list: applications,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取特种兵申请列表失败:', error);
    res.json({
      code: -1,
      message: '获取申请列表失败'
    });
  }
});

router.get('/detail', async (req, res) => {
  try {
    const { id } = req.query;
    const userId = req.user?.id;

    const [applications] = await db.query(`
      SELECT 
        sfa.*,
        u.username,
        u.vip_level,
        u.avatar
      FROM special_forces_applications sfa
      JOIN users u ON sfa.user_id = u.id
      WHERE sfa.id = ? AND sfa.user_id = ?
    `, [id, userId]);

    if (applications.length === 0) {
      return res.json({
        code: -1,
        message: '申请不存在'
      });
    }

    const [solutions] = await db.query(`
      SELECT * FROM special_forces_solutions 
      WHERE application_id = ? 
      ORDER BY created_at DESC
    `, [id]);

    res.json({
      code: 0,
      data: {
        ...applications[0],
        solutions: solutions
      }
    });
  } catch (error) {
    console.error('获取特种兵申请详情失败:', error);
    res.json({
      code: -1,
      message: '获取申请详情失败'
    });
  }
});

router.post('/accept-solution', async (req, res) => {
  try {
    const { solutionId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        code: -1,
        message: '请先登录'
      });
    }

    const [solutions] = await db.query(`
      SELECT sfs.*, sfa.user_id 
      FROM special_forces_solutions sfs
      JOIN special_forces_applications sfa ON sfs.application_id = sfa.id
      WHERE sfs.id = ?
    `, [solutionId]);

    if (solutions.length === 0) {
      return res.json({
        code: -1,
        message: '方案不存在'
      });
    }

    const solution = solutions[0];

    if (solution.user_id !== userId) {
      return res.json({
        code: -1,
        message: '无权操作'
      });
    }

    await db.query(
      'UPDATE special_forces_solutions SET status = "accepted" WHERE id = ?',
      [solutionId]
    );

    await db.query(
      'UPDATE special_forces_applications SET status = "approved" WHERE id = ?',
      [solution.application_id]
    );

    await db.query(
      `INSERT INTO member_profits 
      (user_id, type, reference_id, amount, public_rate, special_rate, rate_increase, start_date, status) 
      VALUES (?, 'special', ?, ?, ?, ?, ?, CURDATE(), 'active')`,
      [userId, solution.application_id, solution.min_amount, solution.public_rate, solution.special_rate, solution.rate_increase]
    );

    res.json({
      code: 0,
      message: '已接受方案，请联系客服办理存款'
    });
  } catch (error) {
    console.error('接受方案失败:', error);
    res.json({
      code: -1,
      message: '接受方案失败'
    });
  }
});

router.post('/reject-solution', async (req, res) => {
  try {
    const { solutionId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        code: -1,
        message: '请先登录'
      });
    }

    const [solutions] = await db.query(`
      SELECT sfs.*, sfa.user_id 
      FROM special_forces_solutions sfs
      JOIN special_forces_applications sfa ON sfs.application_id = sfa.id
      WHERE sfs.id = ?
    `, [solutionId]);

    if (solutions.length === 0) {
      return res.json({
        code: -1,
        message: '方案不存在'
      });
    }

    const solution = solutions[0];

    if (solution.user_id !== userId) {
      return res.json({
        code: -1,
        message: '无权操作'
      });
    }

    await db.query(
      'UPDATE special_forces_solutions SET status = "rejected" WHERE id = ?',
      [solutionId]
    );

    res.json({
      code: 0,
      message: '已拒绝方案'
    });
  } catch (error) {
    console.error('拒绝方案失败:', error);
    res.json({
      code: -1,
      message: '拒绝方案失败'
    });
  }
});

router.get('/my-profits', async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        code: -1,
        message: '请先登录'
      });
    }

    const [profits] = await db.query(`
      SELECT 
        mp.*,
        CASE 
          WHEN mp.type = 'group' THEN ig.name
          ELSE '特种兵专属方案'
        END as name,
        CASE 
          WHEN mp.type = 'group' THEN ig.product_type
          ELSE (SELECT product_type FROM special_forces_applications WHERE id = mp.reference_id)
        END as product_type,
        CASE 
          WHEN mp.type = 'group' THEN ig.term
          ELSE (SELECT term FROM special_forces_solutions WHERE application_id = mp.reference_id LIMIT 1)
        END as term
      FROM member_profits mp
      LEFT JOIN independent_groups ig ON mp.type = 'group' AND mp.reference_id = ig.id
      WHERE mp.user_id = ?
      ORDER BY mp.created_at DESC
    `, [userId]);

    res.json({
      code: 0,
      data: profits
    });
  } catch (error) {
    console.error('获取我的收益失败:', error);
    res.json({
      code: -1,
      message: '获取我的收益失败'
    });
  }
});

module.exports = router;
