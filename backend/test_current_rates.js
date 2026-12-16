const axios = require('axios');

async function testCurrentRates() {
  try {
    console.log('正在测试活钱理财API (localhost)...');
    const response = await axios.get('http://localhost:3000/api/current/list', {
      timeout: 10000
    });
    
    const data = response.data.data || response.data;
    
    console.log(`\n总记录数: ${data.length}`);
    
    const banks = [...new Set(data.map(item => item.bank_name))];
    console.log(`\n银行数量: ${banks.length}`);
    
    console.log('\n银行列表 (按利率排序):');
    data.forEach((item, index) => {
      console.log(`${index + 1}. ${item.bank_name}: ${item.rate}%`);
    });
    
    const expectedBanks = [
      '中国银行', '招商银行', '交通银行', '中信银行', '浦发银行', 
      '民生银行', '光大银行', '平安银行', '华夏银行', '北京银行', 
      '浙商银行', '微众银行', '网商银行'
    ];
    
    const expectedRates = {
      '中国银行': 1.20,
      '招商银行': 1.61,
      '交通银行': 1.26,
      '中信银行': 1.68,
      '浦发银行': 1.65,
      '民生银行': 1.29,
      '光大银行': 1.39,
      '平安银行': 1.96,
      '华夏银行': 1.48,
      '北京银行': 1.38,
      '浙商银行': 1.42,
      '微众银行': 4.95,
      '网商银行': 1.64
    };
    
    console.log('\n预期银行数量:', expectedBanks.length);
    console.log('实际银行数量:', banks.length);
    
    console.log('\n验证结果:');
    const hasAllExpectedBanks = expectedBanks.every(bank => banks.includes(bank));
    const hasExtraBanks = banks.some(bank => !expectedBanks.includes(bank));
    
    console.log(`是否包含所有预期的13家银行: ${hasAllExpectedBanks ? '✓' : '✗'}`);
    console.log(`是否有多余的银行: ${hasExtraBanks ? '✗' : '✓'}`);
    
    if (hasExtraBanks) {
      const extraBanks = banks.filter(bank => !expectedBanks.includes(bank));
      console.log(`多余的银行: ${extraBanks.join(', ')}`);
    }
    
    const missingBanks = expectedBanks.filter(bank => !banks.includes(bank));
    if (missingBanks.length > 0) {
      console.log(`缺少的银行: ${missingBanks.join(', ')}`);
    }
    
    console.log('\n预期总记录数: 13');
    console.log('实际总记录数:', data.length);
    console.log(`记录数是否匹配: ${data.length === 13 ? '✓' : '✗'}`);
    
    console.log('\n利率数据验证:');
    let allRatesMatch = true;
    data.forEach(item => {
      const expectedRate = expectedRates[item.bank_name];
      if (expectedRate !== undefined) {
        const matches = Math.abs(item.rate - expectedRate) < 0.01;
        console.log(`${item.bank_name}: ${item.rate}% (预期: ${expectedRate}%) ${matches ? '✓' : '✗'}`);
        if (!matches) allRatesMatch = false;
      }
    });
    
    console.log(`\n所有利率数据是否匹配: ${allRatesMatch ? '✓' : '✗'}`);
    
  } catch (error) {
    console.error('测试失败:', error.message);
    if (error.code) {
      console.error('错误代码:', error.code);
    }
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

testCurrentRates();
