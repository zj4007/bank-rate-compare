const mysql = require('mysql2/promise');
async function main() {
  const pool = mysql.createPool({ host: 'localhost', port: 3306, user: 'root', password: '', database: 'bank_rate_compare' });
  console.log('连接数据库...');

  // 1. 加 avatar 列（兼容老路由）
  await pool.query('ALTER TABLE users ADD COLUMN avatar VARCHAR(500) NULL AFTER avatar_url');
  console.log('✅ 已添加 avatar 列');

  // 2. 把已有数据从 avatar_url 复制到 avatar
  const [rows] = await pool.query('UPDATE users SET avatar = avatar_url WHERE avatar_url IS NOT NULL AND avatar IS NULL');
  console.log('✅ 已同步 avatar 数据，影响行数:', rows.affectedRows);

  // 3. 验证
  const [cols] = await pool.query('DESCRIBE users');
  console.log('\n当前 users 表字段:');
  cols.forEach(c => console.log(`  ${c.Field} (${c.Type}) ${c.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${c.Default !== null ? 'DEFAULT ' + c.Default : ''}`));

  await pool.end();
}
main().catch(console.error);
