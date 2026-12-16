const axios = require('axios');

async function testFixedRates() {
  try {
    console.log('正在测试特色定存API (localhost)...');
    const response = await axios.get('http://localhost:3000/api/fixed/list', {
      timeout: 10000
    });
    
    const data = response.data.data || response.data;
    
    console.log(`\n总记录数: ${data.length}`);
    
    const banks = [...new Set(data.map(item => item.bank_name))];
    console.log(`\n银行数量: ${banks.length}`);
    
    console.log('\n银行列表:');
    banks.forEach((bank, index) => {
      const bankData = data.filter(item => item.bank_name === bank);
      console.log(`${index + 1}. ${bank} (${bankData.length}条记录)`);
    });
    
    const expectedBanks = [
      '工商银行', '建设银行', '农业银行', '中国银行', '招商银行',
      '交通银行', '邮储银行', '兴业银行', '中信银行', '浦发银行',
      '民生银行', '光大银行', '平安银行', '华夏银行', '广发银行',
      '浙商银行', '恒丰银行', '渤海银行', '北京银行', '长沙银行',
      '宁波银行', '上海银行', '成都银行', '微众银行', '网商银行', '三湘银行'
    ];
    
    console.log('\n预期银行数量:', expectedBanks.length);
    console.log('实际银行数量:', banks.length);
    
    console.log('\n验证结果:');
    const hasAllExpectedBanks = expectedBanks.every(bank => banks.includes(bank));
    const hasExtraBanks = banks.some(bank => !expectedBanks.includes(bank));
    
    console.log(`是否包含所有预期的25家银行: ${hasAllExpectedBanks ? '✓' : '✗'}`);
    console.log(`是否有多余的银行: ${hasExtraBanks ? '✗' : '✓'}`);
    
    if (hasExtraBanks) {
      const extraBanks = banks.filter(bank => !expectedBanks.includes(bank));
      console.log(`多余的银行: ${extraBanks.join(', ')}`);
    }
    
    const missingBanks = expectedBanks.filter(bank => !banks.includes(bank));
    if (missingBanks.length > 0) {
      console.log(`缺少的银行: ${missingBanks.join(', ')}`);
    }
    
    console.log('\n数据示例 (前5条):');
    data.slice(0, 5).forEach((item, index) => {
      console.log(`${index + 1}. ${item.bank_name} - ${item.term} - ${item.rate}%`);
    });
    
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

testFixedRates();
