const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function initForumTables() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    console.log('已连接到MySQL服务器');

    const dbName = process.env.DB_NAME || 'bank_rate_compare';
    await connection.query(`USE \`${dbName}\``);
    console.log(`使用数据库 ${dbName}`);

    const sqlPath = path.join(__dirname, '..', 'database', 'forum_tables.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    for (const statement of statements) {
      try {
        await connection.query(statement);
        console.log('执行成功:', statement.substring(0, 50) + '...');
      } catch (error) {
        if (error.code !== 'ER_TABLE_EXISTS_ERROR') {
          console.error('执行失败:', error.message);
        }
      }
    }

    await connection.end();
    console.log('论坛功能数据库表初始化完成！');
  } catch (error) {
    console.error('数据库表初始化失败:', error);
    process.exit(1);
  }
}

initForumTables();
