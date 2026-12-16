const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const redis = require('../utils/redis');
const bankDataService = require('../services/bankDataService');
const realDataService = require('../services/realDataService');

const mockCurrentRates = bankDataService.getMockCurrentRates();

router.get('/list', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        id,
        bank_name,
        product_name,
        rate,
        min_amount,
        update_time,
        source
      FROM current_rates
      WHERE id IN (
        SELECT MAX(id) FROM current_rates GROUP BY bank_name, product_name
      )
      ORDER BY rate DESC
    `);

    res.json({
      code: 0,
      data: rows
    });
  } catch (error) {
    console.error('获取活期利率数据错误:', error);
    res.status(500).json({
      code: -1,
      message: '获取利率数据失败'
    });
  }
});

router.get('/compare', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        bank_name,
        product_name,
        rate,
        min_amount,
        update_time
      FROM current_rates
      WHERE DATE(update_time) = CURDATE()
      ORDER BY rate DESC
      LIMIT 10
    `);

    res.json({
      code: 0,
      data: rows
    });
  } catch (error) {
    console.error('活期利率对比错误:', error);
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
          product_name,
          rate,
          min_amount,
          update_time,
          source
        FROM current_rates
        WHERE id = ?
      `, [id]);
    } catch (dbError) {
      console.log('数据库查询失败，使用真实数据服务');
      const allRates = await realDataService.getCurrentRates();
      rows = allRates.filter(item => item.id === parseInt(id));
    }
    
    if (!rows || rows.length === 0) {
      console.log('数据库无数据，使用真实数据服务');
      const allRates = await realDataService.getCurrentRates();
      rows = allRates.filter(item => item.id === parseInt(id));
    }
    
    if (!rows || rows.length === 0) {
      return res.json({
        code: -1,
        message: '未找到该银行活期存款数据'
      });
    }
    
    res.json({
      code: 0,
      data: rows[0]
    });
  } catch (error) {
    console.error('获取活钱理财详情错误:', error);
    const allRates = await realDataService.getCurrentRates();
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
