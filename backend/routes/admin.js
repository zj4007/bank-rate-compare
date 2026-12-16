const express = require('express');
const pool = require('../utils/db');
const redis = require('../utils/redis');

const router = express.Router();

const rateTypes = {
  current: {
    table: 'current_rates',
    groupFields: ['bank_name', 'product_name'],
    textFields: { product_name: '产品名称' }
  },
  fixed: {
    table: 'fixed_rates',
    groupFields: ['bank_name', 'term'],
    textFields: { term: '存款期限' }
  },
  usd: {
    table: 'usd_rates',
    groupFields: ['bank_name', 'term'],
    textFields: { term: '存款期限' },
    usdFields: true
  }
};

router.use((req, res, next) => {
  if (!process.env.ADMIN_TOKEN) {
    return res.status(503).json({
      code: -1,
      message: '服务端未配置 ADMIN_TOKEN'
    });
  }

  if (req.get('X-Admin-Token') !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({
      code: 401,
      message: '管理口令错误'
    });
  }

  next();
});

function getConfig(req, res) {
  const config = rateTypes[req.params.type];
  if (!config) {
    res.status(404).json({ code: -1, message: '不支持的利率类型' });
    return null;
  }
  return config;
}

function parseId(value) {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validatePayload(config, body = {}) {
  const data = {
    bank_name: String(body.bank_name || '').trim(),
    rate: Number(body.rate),
    min_amount: body.min_amount === '' || body.min_amount == null ? 0 : Number(body.min_amount)
  };

  if (!data.bank_name || data.bank_name.length > 100) {
    return { error: '请填写有效的银行名称' };
  }
  if (body.rate === '' || body.rate == null || !Number.isFinite(data.rate) || data.rate < 0 || data.rate > 100) {
    return { error: '利率必须是 0 到 100 之间的数字' };
  }
  if (!Number.isFinite(data.min_amount) || data.min_amount < 0) {
    return { error: '起存金额必须是大于或等于 0 的数字' };
  }

  for (const [field, label] of Object.entries(config.textFields)) {
    data[field] = String(body[field] || '').trim();
    const maxLength = field === 'product_name' ? 200 : 50;
    if (!data[field] || data[field].length > maxLength) {
      return { error: `请填写有效的${label}` };
    }
  }

  if (config.usdFields) {
    data.max_amount = body.max_amount === '' || body.max_amount == null ? null : Number(body.max_amount);
    if (data.max_amount !== null && (!Number.isFinite(data.max_amount) || data.max_amount < 0)) {
      return { error: '最高金额必须是大于或等于 0 的数字' };
    }
    data.interest_type = String(body.interest_type || '').trim().slice(0, 50);
    data.early_withdrawal = String(body.early_withdrawal || '').trim().slice(0, 200);
  }

  return { data };
}

async function clearCache(type, id) {
  try {
    await redis.del(`${type}_rates`);
    if (id) {
      await redis.del(`${type}_detail_${id}`);
    }
  } catch (error) {
    console.error('清理利率缓存失败:', error);
  }
}

router.get('/rates/:type', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;

  try {
    const [rows] = await pool.query(`
      SELECT * FROM ${config.table}
      WHERE id IN (
        SELECT MAX(id) FROM ${config.table}
        GROUP BY ${config.groupFields.join(', ')}
      )
      ORDER BY bank_name, update_time DESC, id DESC
    `);
    res.json({ code: 0, data: rows });
  } catch (error) {
    console.error('后台获取利率失败:', error);
    res.status(500).json({ code: -1, message: '获取利率失败' });
  }
});

router.post('/rates/:type', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;

  const { data, error } = validatePayload(config, req.body);
  if (error) {
    return res.status(400).json({ code: -1, message: error });
  }

  try {
    const fields = Object.keys(data);
    const placeholders = fields.map(() => '?').join(', ');
    const [result] = await pool.query(`
      INSERT INTO ${config.table} (${fields.join(', ')}, update_time, source)
      VALUES (${placeholders}, NOW(), '后台手动维护')
    `, Object.values(data));

    await clearCache(req.params.type);
    const [rows] = await pool.query(`SELECT * FROM ${config.table} WHERE id = ?`, [result.insertId]);
    res.status(201).json({ code: 0, data: rows[0] });
  } catch (dbError) {
    console.error('后台新增利率失败:', dbError);
    res.status(500).json({ code: -1, message: '新增利率失败' });
  }
});

router.put('/rates/:type/:id', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ code: -1, message: '无效的记录 ID' });
  }

  const { data, error } = validatePayload(config, req.body);
  if (error) {
    return res.status(400).json({ code: -1, message: error });
  }

  try {
    const fields = Object.keys(data);
    const assignments = fields.map(field => `${field} = ?`).join(', ');
    const [result] = await pool.query(`
      UPDATE ${config.table}
      SET ${assignments}, update_time = NOW(), source = '后台手动维护'
      WHERE id = ?
    `, [...Object.values(data), id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ code: -1, message: '利率记录不存在' });
    }

    await clearCache(req.params.type, id);
    const [rows] = await pool.query(`SELECT * FROM ${config.table} WHERE id = ?`, [id]);
    res.json({ code: 0, data: rows[0] });
  } catch (dbError) {
    console.error('后台更新利率失败:', dbError);
    res.status(500).json({ code: -1, message: '更新利率失败' });
  }
});

router.delete('/rates/:type/:id', async (req, res) => {
  const config = getConfig(req, res);
  if (!config) return;
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ code: -1, message: '无效的记录 ID' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT ${config.groupFields.join(', ')} FROM ${config.table} WHERE id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ code: -1, message: '利率记录不存在' });
    }

    const where = config.groupFields.map(field => `${field} <=> ?`).join(' AND ');
    const values = config.groupFields.map(field => rows[0][field]);
    const [result] = await pool.query(`DELETE FROM ${config.table} WHERE ${where}`, values);

    await clearCache(req.params.type, id);
    res.json({ code: 0, data: { deleted: result.affectedRows } });
  } catch (dbError) {
    console.error('后台删除利率失败:', dbError);
    res.status(500).json({ code: -1, message: '删除利率失败' });
  }
});

module.exports = router;
