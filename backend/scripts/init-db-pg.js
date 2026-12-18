// PostgreSQL 建表脚本 — Render/Neon 部署用
// 用法: DB_TYPE=postgres DATABASE_URL=xxx node scripts/init-db-pg.js
require('dotenv').config();
const { Client } = require('pg');

async function initDatabase() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
  });

  try {
    await client.connect();
    console.log('✅ 已连接到 PostgreSQL');

    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        openid VARCHAR(100) UNIQUE NOT NULL,
        nickname VARCHAR(100),
        avatar_url VARCHAR(500),
        avatar VARCHAR(500),
        is_vip BOOLEAN DEFAULT FALSE,
        vip_expire_time TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,

      `CREATE INDEX IF NOT EXISTS idx_users_openid ON users(openid)`,
      `CREATE INDEX IF NOT EXISTS idx_users_vip ON users(is_vip)`,

      `CREATE TABLE IF NOT EXISTS current_rates (
        id SERIAL PRIMARY KEY,
        bank_name VARCHAR(100) NOT NULL,
        product_name VARCHAR(200) NOT NULL,
        rate DECIMAL(10, 4) NOT NULL,
        min_amount DECIMAL(15, 2) NOT NULL,
        update_time TIMESTAMP NOT NULL,
        source VARCHAR(200)
      )`,
      `CREATE INDEX IF NOT EXISTS idx_current_bank ON current_rates(bank_name)`,
      `CREATE INDEX IF NOT EXISTS idx_current_update ON current_rates(update_time)`,

      `CREATE TABLE IF NOT EXISTS fixed_rates (
        id SERIAL PRIMARY KEY,
        bank_name VARCHAR(100) NOT NULL,
        term VARCHAR(50) NOT NULL,
        rate DECIMAL(10, 4) NOT NULL,
        min_amount DECIMAL(15, 2) NOT NULL,
        update_time TIMESTAMP NOT NULL,
        source VARCHAR(200)
      )`,
      `CREATE INDEX IF NOT EXISTS idx_fixed_bank ON fixed_rates(bank_name)`,
      `CREATE INDEX IF NOT EXISTS idx_fixed_term ON fixed_rates(term)`,
      `CREATE INDEX IF NOT EXISTS idx_fixed_update ON fixed_rates(update_time)`,

      `CREATE TABLE IF NOT EXISTS certificate_rates (
        id SERIAL PRIMARY KEY,
        bank_name VARCHAR(100) NOT NULL,
        product_name VARCHAR(200) NOT NULL,
        term VARCHAR(50) NOT NULL,
        rate DECIMAL(10, 4) NOT NULL,
        min_amount DECIMAL(15, 2) NOT NULL,
        max_amount DECIMAL(15, 2),
        update_time TIMESTAMP NOT NULL,
        source VARCHAR(200)
      )`,

      `CREATE TABLE IF NOT EXISTS usd_rates (
        id SERIAL PRIMARY KEY,
        bank_name VARCHAR(100) NOT NULL,
        term VARCHAR(50) NOT NULL,
        rate DECIMAL(10, 4) NOT NULL,
        min_amount DECIMAL(15, 2) NOT NULL,
        max_amount DECIMAL(15, 2),
        interest_type VARCHAR(50),
        early_withdrawal VARCHAR(200),
        update_time TIMESTAMP NOT NULL,
        source VARCHAR(200)
      )`,
      `CREATE INDEX IF NOT EXISTS idx_usd_bank ON usd_rates(bank_name)`,
      `CREATE INDEX IF NOT EXISTS idx_usd_term ON usd_rates(term)`,
      `CREATE INDEX IF NOT EXISTS idx_usd_update ON usd_rates(update_time)`
    ];

    for (const sql of tables) {
      await client.query(sql);
    }

    console.log('✅ 所有表创建成功！');
    await client.end();
    console.log('🎉 PostgreSQL 数据库初始化完成');
  } catch (err) {
    console.error('❌ 失败:', err.message);
    try { await client.end(); } catch {}
    process.exit(1);
  }
}

initDatabase();
