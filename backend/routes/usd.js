const express = require('express');
const router = express.Router();
const pool = require('../utils/db');
const redis = require('../utils/redis');
const bankDataService = require('../services/bankDataService');
const realDataService = require('../services/realDataService');

const mockUsdRates = bankDataService.getMockUsdRates();

router.get('/list', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        id,
        bank_name,
        term,
        rate,
        min_amount,
        max_amount,
        interest_type,
        early_withdrawal,
        update_time,
        source
      FROM usd_rates
      WHERE id IN (
        SELECT MAX(id) FROM usd_rates GROUP BY bank_name, term
      )
      ORDER BY bank_name, term
    `);

    res.json({
      code: 0,
      data: rows
    });
  } catch (error) {
    console.error('获取美元存款利率数据错误:', error);
    res.status(500).json({
      code: -1,
      message: '获取利率数据失败'
    });
  }
});

router.get('/detail/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `usd_detail_${id}`;
    const cached = await redis.get(cacheKey);
    
    if (cached) {
      return res.json({
        code: 0,
        data: JSON.parse(cached)
      });
    }

    let row;
    try {
      [row] = await pool.query(`
        SELECT 
          id,
          bank_name,
          term,
          rate,
          min_amount,
          max_amount,
          interest_type,
          early_withdrawal,
          update_time,
          source
        FROM usd_rates
        WHERE id = ?
      `, [id]);
    } catch (dbError) {
      console.log('数据库查询失败，使用真实数据服务');
      const allRates = await realDataService.getUsdRates();
      row = allRates.find(item => item.id === parseInt(id));
    }

    if (!row || row.length === 0) {
      console.log('数据库无数据，使用真实数据服务');
      const allRates = await realDataService.getUsdRates();
      row = allRates.find(item => item.id === parseInt(id));
    }

    await redis.set(cacheKey, JSON.stringify(row), 'EX', 3600);

    res.json({
      code: 0,
      data: row
    });
  } catch (error) {
    console.error('获取美元存款详情错误:', error);
    const allRates = await realDataService.getUsdRates();
    const row = allRates.find(item => item.id === parseInt(req.params.id));
    if (row) {
      res.json({
        code: 0,
        data: row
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
