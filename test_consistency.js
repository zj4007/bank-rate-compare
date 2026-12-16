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
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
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

function compareData(data1, data2) {
  if (data1.code !== data2.code) return false;
  if (data1.data.length !== data2.data.length) return false;
  
  for (let i = 0; i < data1.data.length; i++) {
    if (data1.data[i].rate !== data2.data[i].rate) return false;
    if (data1.data[i].update_time !== data2.data[i].update_time) return false;
  }
  
  return true;
}

async function testConsistency() {
  console.log('Testing data consistency (5 requests to each endpoint)...\n');
  
  const endpoints = [
    '/api/fixed/list',
    '/api/exchange/list',
    '/api/current/list',
    '/api/certificate/list',
    '/api/usd/list'
  ];
  
  for (const endpoint of endpoints) {
    console.log(`Testing ${endpoint}`);
    
    const results = [];
    for (let i = 0; i < 5; i++) {
      const data = await testEndpoint(endpoint);
      results.push(data);
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    let allConsistent = true;
    for (let i = 1; i < results.length; i++) {
      if (!compareData(results[0], results[i])) {
        allConsistent = false;
        console.log(`   ✗ Inconsistency detected between request 1 and ${i + 1}`);
        console.log(`     Request 1 first item rate: ${results[0].data[0]?.rate}`);
        console.log(`     Request ${i + 1} first item rate: ${results[i].data[0]?.rate}`);
        break;
      }
    }
    
    if (allConsistent) {
      console.log(`   ✓ All 5 requests returned consistent data`);
      console.log(`   ✓ Data count: ${results[0].data.length}`);
      console.log(`   ✓ First item rate: ${results[0].data[0]?.rate}`);
      console.log(`   ✓ Update time: ${results[0].data[0]?.update_time}`);
    }
    
    console.log();
  }
  
  console.log('Consistency tests completed!');
}

testConsistency();