const cron = require('node-cron');
const bankDataService = require('../services/bankDataService');
const pool = require('./db');
const redis = require('./redis');

async function updateExchangeRates() {
  try {
    console.log('开始更新汇率数据...');
    const rates = await bankDataService.getExchangeRates();
    
    for (const rate of rates) {
      await pool.query(`
        INSERT INTO exchange_rates 
        (bank_name, currency_pair, buy_rate, sell_rate, middle_rate, update_time, source)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        buy_rate = VALUES(buy_rate),
        sell_rate = VALUES(sell_rate),
        middle_rate = VALUES(middle_rate),
        update_time = VALUES(update_time),
        source = VALUES(source)
      `, [rate.bank_name, rate.currency_pair, rate.buy_rate, rate.sell_rate, rate.middle_rate, rate.update_time, rate.source]);
    }
    
    await redis.del('exchange_rates');
    console.log('汇率数据更新完成');
  } catch (error) {
    console.error('更新汇率数据失败:', error);
  }
}

async function updateCurrentRates() {
  try {
    console.log('开始更新活期利率数据...');
    const rates = await bankDataService.getCurrentRates();
    
    for (const rate of rates) {
      await pool.query(`
        INSERT INTO current_rates 
        (bank_name, product_name, rate, min_amount, update_time, source)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        rate = VALUES(rate),
        min_amount = VALUES(min_amount),
        update_time = VALUES(update_time),
        source = VALUES(source)
      `, [rate.bank_name, rate.product_name, rate.rate, rate.min_amount, rate.update_time, rate.source]);
    }
    
    await redis.del('current_rates');
    console.log('活期利率数据更新完成');
  } catch (error) {
    console.error('更新活期利率数据失败:', error);
  }
}

async function updateFixedRates() {
  try {
    console.log('开始更新特色定存利率数据...');
    const rates = await bankDataService.getFixedRates();
    
    for (const rate of rates) {
      await pool.query(`
        INSERT INTO fixed_rates 
        (bank_name, term, rate, min_amount, update_time, source)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        rate = VALUES(rate),
        min_amount = VALUES(min_amount),
        update_time = VALUES(update_time),
        source = VALUES(source)
      `, [rate.bank_name, rate.term, rate.rate, rate.min_amount, rate.update_time, rate.source]);
    }
    
    await redis.del('fixed_rates');
    console.log('特色定存利率数据更新完成');
  } catch (error) {
    console.error('更新特色定存利率数据失败:', error);
  }
}

async function updateCertificateRates() {
  try {
    console.log('开始更新大额存单利率数据...');
    const rates = await bankDataService.getCertificateRates();
    
    for (const rate of rates) {
      await pool.query(`
        INSERT INTO certificate_rates 
        (bank_name, product_name, term, rate, min_amount, max_amount, update_time, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        rate = VALUES(rate),
        min_amount = VALUES(min_amount),
        max_amount = VALUES(max_amount),
        update_time = VALUES(update_time),
        source = VALUES(source)
      `, [rate.bank_name, rate.product_name, rate.term, rate.rate, rate.min_amount, rate.max_amount, rate.update_time, rate.source]);
    }
    
    await redis.del('certificate_rates');
    console.log('大额存单利率数据更新完成');
  } catch (error) {
    console.error('更新大额存单利率数据失败:', error);
  }
}

async function updateAllRates() {
  console.log('========================================');
  console.log('开始更新所有银行利率数据...');
  console.log('========================================');
  
  await updateExchangeRates();
  await updateCurrentRates();
  await updateFixedRates();
  await updateCertificateRates();
  
  console.log('========================================');
  console.log('所有银行利率数据更新完成');
  console.log('========================================');
}

function startScheduler() {
  console.log('启动数据更新定时任务...');
  
  cron.schedule('0 0 * * *', async () => {
    console.log('执行每日数据更新任务...');
    await updateAllRates();
  });
  
  cron.schedule('0 */6 * * *', async () => {
    console.log('执行汇率数据更新任务...');
    await updateExchangeRates();
  });
  
  cron.schedule('0 8 * * *', async () => {
    console.log('执行上午数据更新任务...');
    await updateCurrentRates();
    await updateFixedRates();
    await updateCertificateRates();
  });
  
  cron.schedule('0 20 * * *', async () => {
    console.log('执行下午数据更新任务...');
    await updateCurrentRates();
    await updateFixedRates();
    await updateCertificateRates();
  });
  
  console.log('定时任务已启动:');
  console.log('- 每日00:00更新所有数据');
  console.log('- 每6小时更新汇率数据');
  console.log('- 每日08:00更新存款利率数据');
  console.log('- 每日20:00更新存款利率数据');
}

module.exports = {
  updateAllRates,
  updateExchangeRates,
  updateCurrentRates,
  updateFixedRates,
  updateCertificateRates,
  startScheduler
};
