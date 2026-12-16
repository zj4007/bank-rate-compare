require('dotenv').config();
const pool = require('../utils/db');
const realDataService = require('../services/realDataService');
const logger = require('../utils/logger');

async function updateDatabase() {
  try {
    logger.info('开始更新数据库数据...');

    const updateDate = new Date();

    await updateCurrentRates(updateDate);
    await updateFixedRates(updateDate);
    await updateUsdRates(updateDate);

    logger.info('数据库数据更新完成！');
  } catch (error) {
    logger.error('数据库数据更新失败:', error);
    throw error;
  }
}

async function updateCurrentRates(updateDate) {
  try {
    logger.info('开始更新活期利率数据...');
    const rates = await realDataService.getCurrentRates();

    await pool.query(`
      DELETE FROM current_rates 
      WHERE DATE(update_time) = DATE(?)
    `, [updateDate]);

    for (const rate of rates) {
      await pool.query(`
        INSERT INTO current_rates 
        (bank_name, product_name, rate, min_amount, update_time, source)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        rate.bank_name,
        rate.product_name,
        rate.rate,
        rate.min_amount,
        rate.update_time,
        rate.source
      ]);
    }

    logger.info(`活期利率数据更新完成，共${rates.length}条记录`);
  } catch (error) {
    logger.error('活期利率数据更新失败:', error);
    throw error;
  }
}

async function updateFixedRates(updateDate) {
  try {
    logger.info('开始更新定期利率数据...');
    const rates = await realDataService.getFixedRates();

    await pool.query(`
      DELETE FROM fixed_rates 
      WHERE DATE(update_time) = DATE(?)
    `, [updateDate]);

    for (const rate of rates) {
      await pool.query(`
        INSERT INTO fixed_rates 
        (bank_name, term, rate, min_amount, update_time, source)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        rate.bank_name,
        rate.term,
        rate.rate,
        rate.min_amount,
        rate.update_time,
        rate.source
      ]);
    }

    logger.info(`定期利率数据更新完成，共${rates.length}条记录`);
  } catch (error) {
    logger.error('定期利率数据更新失败:', error);
    throw error;
  }
}

async function updateUsdRates(updateDate) {
  try {
    logger.info('开始更新美元存款数据...');
    const rates = await realDataService.getUsdRates();

    await pool.query(`
      DELETE FROM usd_rates 
      WHERE DATE(update_time) = DATE(?)
    `, [updateDate]);

    for (const rate of rates) {
      await pool.query(`
        INSERT INTO usd_rates 
        (bank_name, term, rate, min_amount, max_amount, interest_type, early_withdrawal, update_time, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        rate.bank_name,
        rate.term,
        rate.rate,
        rate.min_amount,
        rate.max_amount || null,
        rate.interest_type || null,
        rate.early_withdrawal || null,
        rate.update_time,
        rate.source
      ]);
    }

    logger.info(`美元存款数据更新完成，共${rates.length}条记录`);
  } catch (error) {
    logger.error('美元存款数据更新失败:', error);
    throw error;
  }
}

if (require.main === module) {
  updateDatabase()
    .then(() => {
      logger.info('数据更新成功完成');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('数据更新失败:', error);
      process.exit(1);
    });
}

module.exports = { updateDatabase };