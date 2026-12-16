const http = require('http');

const options = {
  hostname: '192.168.2.102',
  port: 3000,
  path: '/api/current',
  method: 'GET'
};

const req = http.request(options, (res) => {
  console.log(`状态码: ${res.statusCode}`);
  console.log(`响应头: ${JSON.stringify(res.headers)}`);
  
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('响应数据:');
    console.log(data);
  });
});

req.on('error', (error) => {
  console.error(`请求错误: ${error.message}`);
});

req.end();
