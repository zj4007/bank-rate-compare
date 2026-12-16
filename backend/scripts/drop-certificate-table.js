const mysql = require('mysql2/promise');
require('dotenv').config();

async function dropCertificateTable() {
  try {
    console.log('数据库配置:');
    console.log('  Host:', process.env.DB_HOST || 'localhost');
    console.log('  User:', process.env.DB_USER || 'root');
    console.log('  Database:', process.env.DB_NAME || 'bank_rate_compare');
    
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'bank_rate_compare'
    });

    console.log('\n数据库连接成功');
    console.log('正在删除 certificate_rates 表...');
    
    await connection.query('DROP TABLE IF EXISTS certificate_rates');
    
    console.log('certificate_rates 表已成功删除');
    
    await connection.end();
  } catch (error) {
    console.error('删除表失败:');
    console.error('  错误代码:', error.code);
    console.error('  错误信息:', error.message);
    console.error('  错误详情:', error);
    process.exit(1);
  }
}

dropCertificateTable();
