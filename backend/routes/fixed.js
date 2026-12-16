const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const redis = require('../utils/redis');
const bankDataService = require('../services/bankDataService');
const realDataService = require('../services/realDataService');

const mockFixedRates = bankDataService.getMockFixedRates();

router.get('/list', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        id,
        bank_name,
        term,
        rate,
        min_amount,
        update_time,
        source
      FROM fixed_rates
      WHERE id IN (
        SELECT MAX(id) FROM fixed_rates GROUP BY bank_name, term
      )
      ORDER BY bank_name, term
    `);

    res.json({
      code: 0,
      data: rows
    });
  } catch (error) {
    console.error('获取定期利率数据错误:', error);
    res.status(500).json({
      code: -1,
      message: '获取利率数据失败'
    });
  }
});

router.get('/compare', async (req, res) => {
  try {
    const { term } = req.query;

    let query = `
      SELECT 
        bank_name,
        term,
        rate,
        min_amount,
        update_time
      FROM fixed_rates
      WHERE DATE(update_time) = CURDATE()
    `;
    
    const params = [];
    if (term) {
      query += ' AND term = ?';
      params.push(term);
    }

    query += ' ORDER BY rate DESC LIMIT 10';

    const [rows] = await pool.query(query, params);

    res.json({
      code: 0,
      data: rows
    });
  } catch (error) {
    console.error('定期存款利率对比错误:', error);
    res.json({
      code: -1,
      message: '获取数据失败'
    });
  }
});

router.get('/terms', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT DISTINCT term
      FROM fixed_rates
      WHERE DATE(update_time) = CURDATE()
      ORDER BY term
    `);

    res.json({
      code: 0,
      data: rows.map(row => row.term)
    });
  } catch (error) {
    console.error('获取期限列表错误:', error);
    res.json({
      code: -1,
      message: '获取数据失败'
    });
  }
});

router.get('/detail/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    let rows;
    try {
      [rows] = await pool.query(`
        SELECT 
          id,
          bank_name,
          term,
          rate,
          min_amount,
          update_time,
          source
        FROM fixed_rates
        WHERE id = ?
      `, [id]);
    } catch (dbError) {
      console.log('数据库查询失败，使用真实数据服务');
      const allRates = await realDataService.getFixedRates();
      rows = allRates.filter(item => item.id === parseInt(id));
    }
    
    if (!rows || rows.length === 0) {
      console.log('数据库无数据，使用真实数据服务');
      const allRates = await realDataService.getFixedRates();
      rows = allRates.filter(item => item.id === parseInt(id));
    }
    
    if (!rows || rows.length === 0) {
      return res.json({
        code: -1,
        message: '未找到该银行特色定存数据'
      });
    }
    
    res.json({
      code: 0,
      data: rows[0]
    });
  } catch (error) {
    console.error('获取特色定存详情错误:', error);
    const allRates = await realDataService.getFixedRates();
    const rows = allRates.filter(item => item.id === parseInt(req.params.id));
    if (rows.length > 0) {
      res.json({
        code: 0,
        data: rows[0]
      });
    } else {
      res.json({
        code: -1,
        message: '获取数据失败'
      });
    }
  }
});

module.exports = router;
