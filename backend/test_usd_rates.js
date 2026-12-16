const axios = require('axios');

async function testUsdRates() {
  try {
    console.log('正在测试美元存款API (localhost)...');
    const response = await axios.get('http://localhost:3000/api/usd/list', {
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
      
      bankData.forEach(item => {
        console.log(`   - ${item.term}: ${item.rate}%`);
      });
    });
    
    const expectedBanks = [
      '兴业银行', '浦发银行', '北京银行', '恒丰银行', 
      '渤海银行', '长沙银行', '上海银行', '成都银行'
    ];
    
    console.log('\n预期银行数量:', expectedBanks.length);
    console.log('实际银行数量:', banks.length);
    
    console.log('\n验证结果:');
    const hasAllExpectedBanks = expectedBanks.every(bank => banks.includes(bank));
    const hasExtraBanks = banks.some(bank => !expectedBanks.includes(bank));
    
    console.log(`是否包含所有预期的8家银行: ${hasAllExpectedBanks ? '✓' : '✗'}`);
    console.log(`是否有多余的银行: ${hasExtraBanks ? '✗' : '✓'}`);
    
    if (hasExtraBanks) {
      const extraBanks = banks.filter(bank => !expectedBanks.includes(bank));
      console.log(`多余的银行: ${extraBanks.join(', ')}`);
    }
    
    const missingBanks = expectedBanks.filter(bank => !banks.includes(bank));
    if (missingBanks.length > 0) {
      console.log(`缺少的银行: ${missingBanks.join(', ')}`);
    }
    
    console.log('\n预期总记录数: 35');
    console.log('实际总记录数:', data.length);
    console.log(`记录数是否匹配: ${data.length === 35 ? '✓' : '✗'}`);
    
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

testUsdRates();
