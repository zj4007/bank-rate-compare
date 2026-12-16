const http = require('http');

function testEndpoint(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: JSON.parse(data)
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: data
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

    req.end();
  });
}

async function runTests() {
  console.log('Testing all API endpoints...\n');
  
  const endpoints = [
    { path: '/api/health', name: 'Health Check' },
    { path: '/api/exchange/list', name: 'Exchange Rates' },
    { path: '/api/exchange/detail/1', name: 'Exchange Rate Detail' },
    { path: '/api/current/list', name: 'Current Deposit Rates' },
    { path: '/api/current/detail/1', name: 'Current Deposit Detail' },
    { path: '/api/fixed/list', name: 'Fixed Deposit Rates' },
    { path: '/api/fixed/detail/1', name: 'Fixed Deposit Detail' },
    { path: '/api/certificate/list', name: 'Certificate Rates' },
    { path: '/api/certificate/detail/1', name: 'Certificate Detail' },
    { path: '/api/usd/list', name: 'USD Rates' },
    { path: '/api/usd/detail/1', name: 'USD Detail' }
  ];
  
  for (const endpoint of endpoints) {
    try {
      console.log(`Testing ${endpoint.name} (${endpoint.path})`);
      const result = await testEndpoint(endpoint.path);
      
      if (result.status === 200 && result.data.code === 0) {
        const count = result.data.data ? (Array.isArray(result.data.data) ? result.data.data.length : 1) : 0;
        console.log(`   ✓ Success - Status: ${result.status}, Code: ${result.data.code}, Items: ${count}`);
        
        if (endpoint.path.includes('/detail/') && result.data.data) {
          console.log(`   Rate: ${result.data.data.rate || result.data.data.middle_rate || 'N/A'}`);
          console.log(`   Update Time: ${result.data.data.update_time}`);
        }
      } else {
        console.log(`   ✗ Failed - Status: ${result.status}, Code: ${result.data.code}, Message: ${result.data.message}`);
      }
    } catch (error) {
      console.log(`   ✗ Error: ${error.message}`);
    }
    console.log();
  }
  
  console.log('\nAll tests completed!');
}

runTests();