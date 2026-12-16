const axios = require('axios');

async function testAPI() {
  try {
    console.log('测试特色定存利率数据...');
    const fixedResponse = await axios.get('http://192.168.43.6:3000/api/fixed/list');
    console.log(`特色定存数据: ${fixedResponse.data.data.length}条`);
    console.log('前5条数据:');
    fixedResponse.data.data.slice(0, 5).forEach(item => {
      console.log(`  ${item.bank_name} ${item.term}: ${item.rate}%`);
    });

    console.log('\n测试美元存款利率数据...');
    const usdResponse = await axios.get('http://192.168.43.6:3000/api/usd/list');
    console.log(`美元存款数据: ${usdResponse.data.data.length}条`);
    console.log('前5条数据:');
    usdResponse.data.data.slice(0, 5).forEach(item => {
      console.log(`  ${item.bank_name} ${item.term}: ${item.rate}%`);
    });

    console.log('\n测试大额存单利率数据...');
    const certResponse = await axios.get('http://192.168.43.6:3000/api/certificate/list');
    console.log(`大额存单数据: ${certResponse.data.data.length}条`);
    console.log('前5条数据:');
    certResponse.data.data.slice(0, 5).forEach(item => {
      console.log(`  ${item.bank_name} ${item.term}: ${item.rate}%`);
    });

    console.log('\n测试活钱理财利率数据...');
    const currentResponse = await axios.get('http://192.168.43.6:3000/api/current/list');
    console.log(`活钱理财数据: ${currentResponse.data.data.length}条`);
    console.log('前5条数据:');
    currentResponse.data.data.slice(0, 5).forEach(item => {
      console.log(`  ${item.bank_name} ${item.product_name}: ${item.rate}%`);
    });

  } catch (error) {
    console.error('API测试失败:', error.message);
  }
}

testAPI();
