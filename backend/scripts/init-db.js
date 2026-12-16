const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDatabase() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    console.log('已连接到MySQL服务器');

    const dbName = process.env.DB_NAME || 'bank_rate_compare';

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`数据库 ${dbName} 创建成功`);

    await connection.query(`USE \`${dbName}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS current_rates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bank_name VARCHAR(100) NOT NULL,
        product_name VARCHAR(200) NOT NULL,
        rate DECIMAL(10, 4) NOT NULL,
        min_amount DECIMAL(15, 2) NOT NULL,
        update_time DATETIME NOT NULL,
        source VARCHAR(200),
        INDEX idx_bank (bank_name),
        INDEX idx_update_time (update_time)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('current_rates 表创建成功');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS fixed_rates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bank_name VARCHAR(100) NOT NULL,
        term VARCHAR(50) NOT NULL,
        rate DECIMAL(10, 4) NOT NULL,
        min_amount DECIMAL(15, 2) NOT NULL,
        update_time DATETIME NOT NULL,
        source VARCHAR(200),
        INDEX idx_bank (bank_name),
        INDEX idx_term (term),
        INDEX idx_update_time (update_time)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('fixed_rates 表创建成功');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS certificate_rates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bank_name VARCHAR(100) NOT NULL,
        product_name VARCHAR(200) NOT NULL,
        term VARCHAR(50) NOT NULL,
        rate DECIMAL(10, 4) NOT NULL,
        min_amount DECIMAL(15, 2) NOT NULL,
        max_amount DECIMAL(15, 2),
        update_time DATETIME NOT NULL,
        source VARCHAR(200),
        INDEX idx_bank (bank_name),
        INDEX idx_term (term),
        INDEX idx_update_time (update_time)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('certificate_rates 表创建成功');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS usd_rates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bank_name VARCHAR(100) NOT NULL,
        term VARCHAR(50) NOT NULL,
        rate DECIMAL(10, 4) NOT NULL,
        min_amount DECIMAL(15, 2) NOT NULL,
        max_amount DECIMAL(15, 2),
        interest_type VARCHAR(50),
        early_withdrawal VARCHAR(200),
        update_time DATETIME NOT NULL,
        source VARCHAR(200),
        INDEX idx_bank (bank_name),
        INDEX idx_term (term),
        INDEX idx_update_time (update_time)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('usd_rates 表创建成功');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        openid VARCHAR(100) UNIQUE NOT NULL,
        nickname VARCHAR(100),
        avatar_url VARCHAR(500),
        is_vip BOOLEAN DEFAULT FALSE,
        vip_expire_time DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_openid (openid),
        INDEX idx_vip (is_vip)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('users 表创建成功');

    await connection.end();
    console.log('数据库初始化完成！');
  } catch (error) {
    console.error('数据库初始化失败:', error);
    process.exit(1);
  }
}

initDatabase();