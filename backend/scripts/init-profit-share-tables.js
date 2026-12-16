const db = require('../utils/db');

async function initProfitShareTables() {
  console.log('开始初始化收益分享数据库表...');

  try {
    const sql = require('fs').readFileSync(
      require('path').join(__dirname, '../database/profit_share_tables.sql'),
      'utf8'
    );

    const statements = sql.split(';').filter(stmt => stmt.trim());

    for (const statement of statements) {
      if (statement.trim()) {
        await db.query(statement);
        console.log('执行成功:', statement.substring(0, 50) + '...');
      }
    }

    console.log('收益分享数据库表初始化完成！');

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

  const users = await db.query('SELECT id FROM users LIMIT 5');
  if (users.length === 0) {
    console.log('没有用户数据，跳过示例数据插入');
    return;
  }

  const userId = users[0].id;

  await db.query(`
    INSERT INTO profit_shares 
    (user_id, type, bank_name, product_type, amount, rate, term, profit, profit_days, content, is_anonymous, likes_count, comments_count, views_count, status)
    VALUES 
    (?, 'independent_group', '工商银行', '特色定存', 50000.00, 2.10, '1年', 1050.00, 365, '参加了工商银行VIP独立团，利率从1.75%提升到2.10%，一年多赚了1050元，太棒了！', 0, 128, 23, 856, 'approved'),
    (?, 'special_forces', '建设银行', '美元存款', 20000.00, 2.90, '6个月', 290.00, 180, '特种兵服务真的给力，私人订制的美元存款产品，利率比普通存款高0.4%，半年收益290美元', 0, 96, 15, 623, 'approved'),
    (?, 'normal', '招商银行', '活钱理财', 100000.00, 1.50, '活期', 1500.00, 365, '活钱理财的利率也不错，1.5%的活期利率，随时存取很方便', 1, 64, 8, 412, 'approved')
  `, [userId, userId, userId]);

  const shares = await db.query('SELECT id FROM profit_shares');
  
  for (const share of shares) {
    await db.query(`
      INSERT INTO profit_share_comments (share_id, user_id, content, likes_count)
      VALUES (?, ?, '恭喜恭喜，收益不错！', 12)
    `, [share.id, userId]);
  }

  console.log('示例数据插入完成！');
}

if (require.main === module) {
  initProfitShareTables()
    .then(() => {
      console.log('初始化成功完成！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('初始化失败:', error);
      process.exit(1);
    });
}

module.exports = initProfitShareTables;
