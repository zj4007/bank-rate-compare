const http = require('http');

function testEndpoint(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: JSON.parse(responseData)
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: responseData
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.setTimeout(5000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('开始测试所有API端点...');
  console.log('='.repeat(60));
  console.log();
  
  let passedTests = 0;
  let failedTests = 0;

  const endpoints = [
    { path: '/api/health', name: 'Health Check', method: 'GET' },
    { path: '/api/current/list', name: 'Current Deposit Rates', method: 'GET' },
    { path: '/api/fixed/list', name: 'Fixed Deposit Rates', method: 'GET' },
    { path: '/api/usd/list', name: 'USD Rates', method: 'GET' },
    { path: '/api/rates/banks?type=current', name: 'Current Banks', method: 'GET' },
    { path: '/api/rates/banks?type=fixed', name: 'Fixed Banks', method: 'GET' },
    { path: '/api/rates/banks?type=usd', name: 'USD Banks', method: 'GET' },
    { path: '/api/rates/terms?type=current', name: 'Current Terms', method: 'GET' },
    { path: '/api/rates/terms?type=fixed', name: 'Fixed Terms', method: 'GET' },
    { path: '/api/rates/terms?type=usd', name: 'USD Terms', method: 'GET' },
    { path: '/api/rates/trend?type=current&days=7', name: 'Current Trend (7 days)', method: 'GET' },
    { path: '/api/rates/trend?type=fixed&days=30', name: 'Fixed Trend (30 days)', method: 'GET' },
    { path: '/api/rates/trend?type=usd&days=90', name: 'USD Trend (90 days)', method: 'GET' },
    { path: `/api/rates/trend?type=current&bank=${encodeURIComponent('工商银行')}&days=7`, name: 'Current Trend with Bank', method: 'GET' },
    { path: `/api/rates/trend?type=fixed&term=${encodeURIComponent('1年')}&days=30`, name: 'Fixed Trend with Term', method: 'GET' }
  ];
  
  for (const endpoint of endpoints) {
    try {
      console.log(`测试 ${endpoint.name} (${endpoint.method} ${endpoint.path})`);
      const result = await testEndpoint(endpoint.path, endpoint.method);
      
      if (result.status === 200 && result.data.code === 0) {
        const count = result.data.data ? (Array.isArray(result.data.data) ? result.data.data.length : 1) : 0;
        console.log(`   ✓ 成功 - 状态: ${result.status}, 代码: ${result.data.code}, 数据项: ${count}`);
        passedTests++;
      } else {
        console.log(`   ✗ 失败 - 状态: ${result.status}, 代码: ${result.data.code}, 消息: ${result.data.message}`);
        failedTests++;
      }
    } catch (error) {
      console.log(`   ✗ 错误: ${error.message}`);
      failedTests++;
    }
    console.log();
  }
  
  console.log('='.repeat(60));
  console.log('测试完成！');
  console.log(`通过: ${passedTests} | 失败: ${failedTests} | 总计: ${endpoints.length}`);
  console.log('='.repeat(60));
}

runTests();
