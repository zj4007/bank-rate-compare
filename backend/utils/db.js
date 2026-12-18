// 数据库双驱动适配层：MySQL 和 PostgreSQL 都支持
// 路由文件里 pool.query(sql, [params]) 的占位符统一用 ?
// 本文件负责自动适配 Postgres 的 $1, $2, $3 语法
const logger = require('./logger');

const dbType = (process.env.DB_TYPE || 'mysql').toLowerCase();

if (dbType === 'postgres' || dbType === 'postgresql') {
  // ===== PostgreSQL 模式 =====
  const { Pool } = require('pg');
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
  });

  // 自动把 ? 占位符转换成 $1, $2, $3...
  function convertPlaceholders(sql) {
    let n = 0;
    return sql.replace(/\?/g, () => `$${++n}`);
  }

  // 把 MySQL 函数名映射到 Postgres
  function normalizeSql(sql) {
    // DATE_FORMAT(col, '%Y-%m-%d') → to_char(col, 'YYYY-MM-DD')
    sql = sql.replace(/DATE_FORMAT\s*\(\s*([^,]+)\s*,\s*'([^']+)'\s*\)/gi, (_, col, fmt) => {
      const pgFmt = fmt
        .replace(/%Y/g, 'YYYY').replace(/%y/g, 'YY')
        .replace(/%m/g, 'MM').replace(/%d/g, 'DD')
        .replace(/%H/g, 'HH24').replace(/%h/g, 'HH')
        .replace(/%i/g, 'MI').replace(/%s/g, 'SS');
      return `to_char(${col}, '${pgFmt}')`;
    });
    // IFNULL → COALESCE
    sql = sql.replace(/\bIFNULL\s*\(/gi, 'COALESCE(');
    // 反引号 → 双引号（Postgres 标识符用双引号）
    sql = sql.replace(/`([^`]+)`/g, '"$1"');
    // 布尔 0/1 → true/false
    sql = sql.replace(/\b(\w+)\s*=\s*1\b/g, '$1 = true');
    sql = sql.replace(/\b(\w+)\s*=\s*0\b/g, '$1 = false');
    return convertPlaceholders(sql);
  }

  const originalQuery = pool.query.bind(pool);
  pool.query = function(sql, params) {
    if (typeof sql === 'string') {
      sql = normalizeSql(sql);
    }
    return originalQuery(sql, params);
  };

  pool.on('error', (err) => {
    logger.error('Postgres pool error:', err);
  });

  module.exports = pool;
} else {
  // ===== MySQL 模式（默认，兼容本地开发） =====
  const mysql = require('mysql2/promise');
  
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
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
      logger.info('MySQL 数据库连接成功');
    })
    .catch((err) => {
      logger.error('MySQL 数据库连接失败:', err.message);
    });

  module.exports = pool;
}

// 在模块加载时也能做一次快速连接测试（仅本地开发）
if (dbType === 'mysql') {
  try {
    const p = module.exports;
    if (p && typeof p.query === 'function') {
      // no-op, connection check done above
    }
  } catch (e) {}
}
