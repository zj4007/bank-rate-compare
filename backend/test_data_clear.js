const axios = require('axios');

async function testAllModules() {
  try {
    console.log('正在测试所有模块的数据清空情况...\n');

    const endpoints = [
      { name: '活钱理财', url: 'http://localhost:3000/api/current/list' },
      { name: '特色定存', url: 'http://localhost:3000/api/fixed/list' },
      { name: '美元存款', url: 'http://localhost:3000/api/usd/list' }
    ];

    for (const endpoint of endpoints) {
      console.log(`测试 ${endpoint.name} 模块...`);
      
      try {
        const response = await axios.get(endpoint.url, {
          timeout: 10000
        });
        
        const data = response.data.data || response.data;
        const count = Array.isArray(data) ? data.length : 0;
        
        console.log(`  数据量: ${count} 条`);
        
        if (count === 0) {
          console.log(`  ✓ ${endpoint.name} 数据已清空\n`);
        } else {
          console.log(`  ✗ ${endpoint.name} 数据未清空，仍存在 ${count} 条数据`);
          console.log(`  前3条数据:`);
          data.slice(0, 3).forEach((item, index) => {
            console.log(`    ${index + 1}. ${item.bank_name || item.product_name || '未知'} - ${item.rate || 'N/A'}%`);
          });
          console.log();
        }
      } catch (error) {
        console.error(`  ✗ 请求失败: ${error.message}\n`);
      }
    }

    console.log('测试完成！');
  } catch (error) {
    console.error('测试失败:', error.message);
  }
}

testAllModules();
