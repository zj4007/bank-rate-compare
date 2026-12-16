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
  console.log('Testing API endpoints...\n');
  
  try {
    console.log('1. Testing /api/health');
    const health = await testEndpoint('/api/health');
    console.log(`   Status: ${health.status}`);
    console.log(`   Response:`, JSON.stringify(health.data, null, 2));
    console.log();
    
    console.log('2. Testing /api/fixed/list');
    const fixed = await testEndpoint('/api/fixed/list');
    console.log(`   Status: ${fixed.status}`);
    console.log(`   Code: ${fixed.data.code}`);
    console.log(`   Data count: ${fixed.data.data ? fixed.data.data.length : 0}`);
    if (fixed.data.data && fixed.data.data.length > 0) {
      console.log(`   First item:`, JSON.stringify(fixed.data.data[0], null, 2));
    }
    console.log();
    
    console.log('3. Testing /api/fixed/detail/1');
    const detail = await testEndpoint('/api/fixed/detail/1');
    console.log(`   Status: ${detail.status}`);
    console.log(`   Code: ${detail.data.code}`);
    console.log(`   Response:`, JSON.stringify(detail.data.data, null, 2));
    console.log();
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

runTests();