const mysql = require('mysql2/promise');
const logger = require('./logger');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true
});

pool.getConnection()
  .then(() => {
    logger.info('数据库连接成功');
  })
  .catch((err) => {
    logger.error('数据库连接失败:', err);
  });

module.exports = pool;
