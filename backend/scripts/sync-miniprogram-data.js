/**
 * 同步数据库最新利率数据 → 小程序内置快照
 *
 * 用法（在 backend 目录）：
 *   node scripts/sync-miniprogram-data.js
 *
 * 作用：从 MySQL 读取 current_rates / fixed_rates / usd_rates 三张表的最新数据，
 * 生成 miniprogram/data/rates-data.js。小程序在后端连不上时读取这份快照，
 * 从而始终展示你后台手动维护的最新真实数据，而不是写死的旧假数据。
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const OUT_FILE = path.join(__dirname, '..', '..', 'miniprogram', 'data', 'rates-data.js');

// 把 mysql 的 DECIMAL 字符串转为数字；空值给默认
const num = (v, d = 0) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : d;
};
const str = (v, d = '') => (v === null || v === undefined || v === '' ? d : String(v));

// 统一时间格式为小程序可直接 new Date() 的形式
function fmtTime(v) {
  if (!v) return '';
  const d = v instanceof Date ? v : new Date(v);
  if (isNaN(d.getTime())) return String(v);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'bank_rate_compare'
  });

  try {
    // 每张表取每个(银行+期限/产品)的最新一条，避免历史重复记录
    const [current] = await conn.query(`
      SELECT cr.* FROM current_rates cr
      JOIN (SELECT bank_name, product_name, MAX(update_time) AS mt FROM current_rates GROUP BY bank_name, product_name) x
        ON cr.bank_name = x.bank_name AND cr.product_name = x.product_name AND cr.update_time = x.mt
      ORDER BY cr.rate DESC
    `);
    const [fixed] = await conn.query(`
      SELECT fr.* FROM fixed_rates fr
      JOIN (SELECT bank_name, term, MAX(update_time) AS mt FROM fixed_rates GROUP BY bank_name, term) x
        ON fr.bank_name = x.bank_name AND fr.term = x.term AND fr.update_time = x.mt
      ORDER BY fr.rate DESC
    `);
    const [usd] = await conn.query(`
      SELECT ur.* FROM usd_rates ur
      JOIN (SELECT bank_name, term, MAX(update_time) AS mt FROM usd_rates GROUP BY bank_name, term) x
        ON ur.bank_name = x.bank_name AND ur.term = x.term AND ur.update_time = x.mt
      ORDER BY ur.rate DESC
    `);

    const currentList = current.map((r, i) => ({
      id: i + 1,
      bank_name: str(r.bank_name),
      product_name: str(r.product_name, '活钱理财'),
      rate: num(r.rate),
      min_amount: num(r.min_amount, 0.1),
      max_amount: num(r.max_amount, 100000),
      interest_type: str(r.interest_type, '按日计息'),
      early_withdrawal: str(r.early_withdrawal, '随时可取'),
      update_time: fmtTime(r.update_time),
      source: str(r.source, '后台维护')
    }));

    const fixedList = fixed.map((r, i) => ({
      id: i + 1,
      bank_name: str(r.bank_name),
      term: str(r.term),
      rate: num(r.rate),
      min_amount: num(r.min_amount, 50),
      update_time: fmtTime(r.update_time),
      source: str(r.source, '后台维护')
    }));

    const usdList = usd.map((r, i) => ({
      id: i + 1,
      bank_name: str(r.bank_name),
      term: str(r.term),
      rate: num(r.rate),
      min_amount: num(r.min_amount, 2000),
      max_amount: r.max_amount == null ? null : num(r.max_amount),
      interest_type: str(r.interest_type, '到期还本付息'),
      early_withdrawal: str(r.early_withdrawal, '支持提前支取，按活期利率计息'),
      update_time: fmtTime(r.update_time),
      source: str(r.source, '后台维护')
    }));

    const syncedAt = fmtTime(new Date());
    const header = `/**
 * 小程序内置利率数据快照（由 backend/scripts/sync-miniprogram-data.js 自动生成）
 * 同步时间：${syncedAt}
 * 数据来源：MySQL bank_rate_compare 数据库（后台手动维护的最新数据）
 * 请勿手动修改；数据库更新后重新运行同步脚本即可。
 */
module.exports = {\n`;

    const body =
      `  syncedAt: ${JSON.stringify(syncedAt)},\n` +
      `  current: ${JSON.stringify(currentList, null, 2)},\n` +
      `  fixed: ${JSON.stringify(fixedList, null, 2)},\n` +
      `  usd: ${JSON.stringify(usdList, null, 2)}\n` +
      `};\n`;

    fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
    fs.writeFileSync(OUT_FILE, header + body, 'utf8');

    console.log('✓ 同步完成 → ' + OUT_FILE);
    console.log(`  活钱理财 ${currentList.length} 条 / 特色定存 ${fixedList.length} 条 / 美元存款 ${usdList.length} 条`);
    console.log('  同步时间：' + syncedAt);
  } finally {
    await conn.end();
  }
}

main().catch(e => {
  console.error('同步失败：', e.message);
  process.exit(1);
});
