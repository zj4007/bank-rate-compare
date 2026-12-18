// 导出本地 MySQL 数据到 JSON，用于迁移到云端 MySQL
// 用法: cd backend && node scripts/export-data.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../utils/db');

const TABLES = ['users', 'current_rates', 'fixed_rates', 'usd_rates', 'checkins', 'posts', 'points_records', 'vip_orders'];

(async () => {
  const outDir = path.join(__dirname, '..', 'migrations');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  
  const dump = {};
  for (const table of TABLES) {
    try {
      const [rows] = await pool.query(`SELECT * FROM ${table}`);
      dump[table] = rows;
      console.log(`  ${table}: ${rows.length} rows`);
    } catch (e) {
      console.log(`  ${table}: skip (${e.code || 'not exist'})`);
    }
  }
  
  const outFile = path.join(outDir, `mydb-dump-${Date.now()}.json`);
  fs.writeFileSync(outFile, JSON.stringify(dump, null, 2), 'utf8');
  console.log(`\n✅ 导出完成: ${outFile}`);
  console.log(`   用 mysql 客户端导入到云端，或让我生成 INSERT SQL`);
  await pool.end();
})();
