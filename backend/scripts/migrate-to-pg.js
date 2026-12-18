// 数据迁移：本地 MySQL → Neon/Render PostgreSQL
// 用法:
//   1. 确保本地 MySQL 能连（.env 里的 DB_* 配置）
//   2. 设置远程 Postgres 连接字符串：
//      $env:PG_URL="postgresql://user:pwd@host:5432/dbname?sslmode=require"
//   3. node scripts/migrate-to-pg.js
require('dotenv').config();
const mysql = require('mysql2/promise');
const { Client } = require('pg');

const TABLES = [
  { name: 'users', columns: ['id', 'openid', 'nickname', 'avatar_url', 'avatar', 'is_vip', 'vip_expire_time', 'created_at', 'updated_at'] },
  { name: 'current_rates', columns: ['id', 'bank_name', 'product_name', 'rate', 'min_amount', 'update_time', 'source'] },
  { name: 'fixed_rates', columns: ['id', 'bank_name', 'term', 'rate', 'min_amount', 'update_time', 'source'] },
  { name: 'certificate_rates', columns: ['id', 'bank_name', 'product_name', 'term', 'rate', 'min_amount', 'max_amount', 'update_time', 'source'] },
  { name: 'usd_rates', columns: ['id', 'bank_name', 'term', 'rate', 'min_amount', 'max_amount', 'interest_type', 'early_withdrawal', 'update_time', 'source'] }
];

async function migrate() {
  const pgUrl = process.env.PG_URL || process.env.DATABASE_URL;
  if (!pgUrl) {
    console.error('❌ 请设置 PG_URL 或 DATABASE_URL 环境变量');
    console.error('   例: PG_URL="postgresql://user:pwd@host:5432/dbname?sslmode=require"');
    process.exit(1);
  }

  // 连本地 MySQL
  const my = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'bank_rate_compare'
  });
  console.log('✅ 已连接本地 MySQL');

  // 连远程 Postgres
  const pg = new Client({ connectionString: pgUrl });
  await pg.connect();
  console.log('✅ 已连接远程 PostgreSQL');

  try {
    // 清掉远程旧数据
    for (const t of TABLES) {
      await pg.query(`DELETE FROM "${t.name}"`);
    }
    console.log('🗑️ 远程旧数据已清空');

    // 逐表迁移
    for (const t of TABLES) {
      const [rows] = await my.query(`SELECT ${t.columns.map(c => `\`${c}\``).join(',')} FROM \`${t.name}\``);
      if (rows.length === 0) {
        console.log(`  ${t.name}: 0 rows (跳过)`);
        continue;
      }

      for (const row of rows) {
        const cols = t.columns;
        const vals = cols.map(c => {
          let v = row[c];
          if (c === 'is_vip') return v ? 'true' : 'false';
          if (v === null || v === undefined) return null;
          if (v instanceof Date) return v.toISOString();
          return v;
        });
        const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
        const sql = `INSERT INTO "${t.name}" (${cols.map(c => `"${c}"`).join(', ')}) VALUES (${placeholders})`;
        await pg.query(sql, vals);
      }

      // 重置 serial 序列（避免后续 INSERT 撞上已有 id）
      await pg.query(`SELECT setval('${t.name}_id_seq', (SELECT COALESCE(MAX(id), 0) FROM "${t.name}"))`);

      console.log(`  ${t.name}: ${rows.length} rows ✅`);
    }

    console.log('\n🎉 迁移完成！');
  } finally {
    await my.end();
    await pg.end();
  }
}

migrate().catch(e => { console.error('❌ 迁移失败:', e.message); process.exit(1); });
