const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const { authMiddleware, vipMiddleware } = require('../middleware/auth');

router.get('/list', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { type, isActive } = req.query;

    let query = 'SELECT * FROM rate_alerts WHERE user_id = ?';
    const params = [userId];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    if (isActive !== undefined) {
      query += ' AND is_active = ?';
      params.push(isActive === 'true' ? 1 : 0);
    }

    query += ' ORDER BY created_at DESC';

    const [alerts] = await pool.query(query, params);

    res.json({
      code: 0,
      data: alerts
    });
  } catch (error) {
    console.error('获取预警列表错误:', error);
    res.json({
      code: -1,
      message: '获取预警列表失败'
    });
  }
});

router.post('/create', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { type, bankName, productId, targetRate, alertType, changeThreshold } = req.body;

    if (!type || !alertType) {
      return res.json({
        code: -1,
        message: '参数不完整'
      });
    }

    if (alertType === 'above' || alertType === 'below') {
      if (!targetRate) {
        return res.json({
          code: -1,
          message: '目标利率不能为空'
        });
      }
    }

    if (alertType === 'change') {
      if (!changeThreshold) {
        return res.json({
          code: -1,
          message: '变化阈值不能为空'
        });
      }
    }

    const [userAlerts] = await pool.query(
      'SELECT COUNT(*) as count FROM rate_alerts WHERE user_id = ? AND is_active = 1',
      [userId]
    );

    const [userInfo] = await pool.query(
      'SELECT is_vip FROM users WHERE id = ?',
      [userId]
    );

    const maxAlerts = userInfo[0].is_vip ? 999 : 3;

    if (userAlerts[0].count >= maxAlerts) {
      return res.json({
        code: -1,
        message: `免费用户最多可设置${maxAlerts}个预警，开通VIP可解锁更多`
      });
    }

    await pool.query(
      'INSERT INTO rate_alerts (user_id, type, bank_name, product_id, target_rate, alert_type, change_threshold) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, type, bankName, productId, targetRate, alertType, changeThreshold]
    );

    res.json({
      code: 0,
      message: '预警创建成功'
    });
  } catch (error) {
    console.error('创建预警错误:', error);
    res.json({
      code: -1,
      message: '创建预警失败'
    });
  }
});

router.put('/update/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const alertId = req.params.id;
    const { targetRate, alertType, changeThreshold, isActive } = req.body;

    const [existing] = await pool.query(
      'SELECT * FROM rate_alerts WHERE id = ? AND user_id = ?',
      [alertId, userId]
    );

    if (existing.length === 0) {
      return res.json({
        code: -1,
        message: '预警不存在'
      });
    }

    const updateFields = [];
    const updateValues = [];

    if (targetRate !== undefined) {
      updateFields.push('target_rate = ?');
      updateValues.push(targetRate);
    }

    if (alertType !== undefined) {
      updateFields.push('alert_type = ?');
      updateValues.push(alertType);
    }

    if (changeThreshold !== undefined) {
      updateFields.push('change_threshold = ?');
      updateValues.push(changeThreshold);
    }

    if (isActive !== undefined) {
      updateFields.push('is_active = ?');
      updateValues.push(isActive ? 1 : 0);
    }

    if (updateFields.length === 0) {
      return res.json({
        code: -1,
        message: '没有要更新的字段'
      });
    }

    updateFields.push('updated_at = NOW()');
    updateValues.push(alertId, userId);

    await pool.query(
      `UPDATE rate_alerts SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
      updateValues
    );

    res.json({
      code: 0,
      message: '预警更新成功'
    });
  } catch (error) {
    console.error('更新预警错误:', error);
    res.json({
      code: -1,
      message: '更新预警失败'
    });
  }
});

router.delete('/delete/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const alertId = req.params.id;

    const [existing] = await pool.query(
      'SELECT * FROM rate_alerts WHERE id = ? AND user_id = ?',
      [alertId, userId]
    );

    if (existing.length === 0) {
      return res.json({
        code: -1,
        message: '预警不存在'
      });
    }

    await pool.query(
      'DELETE FROM rate_alerts WHERE id = ? AND user_id = ?',
      [alertId, userId]
    );

    res.json({
      code: 0,
      message: '预警删除成功'
    });
  } catch (error) {
    console.error('删除预警错误:', error);
    res.json({
      code: -1,
      message: '删除预警失败'
    });
  }
});

router.get('/check', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const { type } = req.query;

    let query = `
      SELECT ra.*, 
             CASE 
               WHEN ra.alert_type = 'above' THEN 
                 (SELECT rate FROM ${type === 'current' ? 'current_rates' : type === 'fixed' ? 'fixed_rates' : 'usd_rates'} 
                  WHERE bank_name = ra.bank_name ${type === 'fixed' ? 'AND term = ?' : ''} 
                  ORDER BY update_time DESC LIMIT 1)
               WHEN ra.alert_type = 'below' THEN 
                 (SELECT rate FROM ${type === 'current' ? 'current_rates' : type === 'fixed' ? 'fixed_rates' : 'usd_rates'} 
                  WHERE bank_name = ra.bank_name ${type === 'fixed' ? 'AND term = ?' : ''} 
                  ORDER BY update_time DESC LIMIT 1)
               ELSE NULL
             END as current_rate
      FROM rate_alerts ra 
      WHERE ra.user_id = ? AND ra.is_active = 1
    `;

    const params = [userId];

    if (type === 'fixed') {
      params.push(ra.product_id);
    }

    const [alerts] = await pool.query(query, params);

    const triggeredAlerts = alerts.filter(alert => {
      if (alert.alert_type === 'above' && alert.current_rate >= alert.target_rate) {
        return true;
      }
      if (alert.alert_type === 'below' && alert.current_rate <= alert.target_rate) {
        return true;
      }
      return false;
    });

    res.json({
      code: 0,
      data: {
        total: alerts.length,
        triggered: triggeredAlerts.length,
        alerts: alerts.map(alert => ({
          ...alert,
          isTriggered: triggeredAlerts.some(ta => ta.id === alert.id)
        }))
      }
    });
  } catch (error) {
    console.error('检查预警错误:', error);
    res.json({
      code: -1,
      message: '检查预警失败'
    });
  }
});

router.get('/statistics', authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;

    const [stats] = await pool.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active,
        COUNT(DISTINCT type) as types
      FROM rate_alerts 
      WHERE user_id = ?
    `, [userId]);

    const [byType] = await pool.query(`
      SELECT 
        type,
        COUNT(*) as count,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active
      FROM rate_alerts 
      WHERE user_id = ?
      GROUP BY type
    `, [userId]);

    res.json({
      code: 0,
      data: {
        total: stats[0].total,
        active: stats[0].active,
        types: stats[0].types,
        byType
      }
    });
  } catch (error) {
    console.error('获取预警统计错误:', error);
    res.json({
      code: -1,
      message: '获取预警统计失败'
    });
  }
});

module.exports = router;
