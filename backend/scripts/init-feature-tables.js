const pool = require('../utils/db');
const fs = require('fs');
const path = require('path');

async function executeSQLFile() {
  try {
    const sqlFilePath = path.join(__dirname, '..', 'database', 'feature_tables.sql');
    const sql = fs.readFileSync(sqlFilePath, 'utf8');

    console.log('开始执行SQL文件...');
    await pool.query(sql);
    console.log('SQL文件执行成功！');
  } catch (error) {
    console.error('执行SQL文件失败:', error);
  }
}

executeSQLFile();
