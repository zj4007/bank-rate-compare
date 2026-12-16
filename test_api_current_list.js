const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/current/list',
  method: 'GET'
};

const req = http.request(options, (res) => {
  console.log(`状态码: ${res.statusCode}`);
  
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('响应数据:');
    const jsonData = JSON.parse(data);
    console.log(JSON.stringify(jsonData, null, 2));
    console.log(`\n数据条数: ${jsonData.data ? jsonData.data.length : 0}`);
  });
});

req.on('error', (error) => {
  console.error(`请求错误: ${error.message}`);
});

req.end();
