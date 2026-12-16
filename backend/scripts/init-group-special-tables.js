const db = require('../utils/db');

async function initGroupSpecialTables() {
  console.log('开始初始化独立团和特种兵数据库表...');

  try {
    const sql = require('fs').readFileSync(
      require('path').join(__dirname, '../database/group_special_tables.sql'),
      'utf8'
    );

    const statements = sql.split(';').filter(stmt => stmt.trim());

    for (const statement of statements) {
      if (statement.trim()) {
        await db.query(statement);
        console.log('执行成功:', statement.substring(0, 50) + '...');
      }
    }

    console.log('独立团和特种兵数据库表初始化完成！');

    await insertSampleData();
    console.log('示例数据插入完成！');

  } catch (error) {
    console.error('初始化失败:', error);
    throw error;
  } finally {
    await db.end();
  }
}

async function insertSampleData() {
  console.log('插入示例数据...');

  await db.query(`
    INSERT INTO independent_groups 
    (name, description, product_type, bank_name, public_rate, group_rate, rate_increase, term, min_amount, max_amount, target_members, current_members, min_vip_level, start_time, end_time, status)
    VALUES 
    ('工商银行VIP独立团', '工商银行专属高利率存款，仅限VIP会员', 'fixed', '工商银行', 1.75, 2.10, 0.35, '1年', 50000, 500000, 50, 32, 1, '2026-01-12 00:00:00', '2026-01-31 23:59:59', 'recruiting'),
    ('建设银行美元存款团', '美元存款高利率，稀缺名额', 'usd', '建设银行', 2.50, 2.90, 0.40, '6个月', 10000, 200000, 30, 28, 2, '2026-01-12 00:00:00', '2026-01-25 23:59:59', 'recruiting'),
    ('招商银行活钱理财团', '活期存款高利率，随时存取', 'current', '招商银行', 1.20, 1.50, 0.30, '活期', 10000, 100000, 100, 85, 1, '2026-01-10 00:00:00', '2026-01-20 23:59:59', 'recruiting')
  `);

  console.log('示例数据插入完成！');
}

if (require.main === module) {
  initGroupSpecialTables()
    .then(() => {
      console.log('初始化成功完成！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('初始化失败:', error);
      process.exit(1);
    });
}

module.exports = initGroupSpecialTables;
