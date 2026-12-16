const pool = require('../utils/db');

async function checkProfitShares() {
  try {
    const connection = await pool.getConnection();
    
    console.log('检查收益分享数据...\n');
    
    // 检查表是否存在
    const [tables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = 'bank_rate_compare' 
      AND TABLE_NAME = 'profit_shares'
    `);
    
    if (tables.length === 0) {
      console.log('❌ profit_shares 表不存在');
      connection.release();
      return;
    }
    
    console.log('✓ profit_shares 表存在\n');
    
    // 检查数据总数
    const [countResult] = await connection.query('SELECT COUNT(*) as total FROM profit_shares');
    console.log(`📊 收益分享总数: ${countResult[0].total}\n`);
    
    if (countResult[0].total === 0) {
      console.log('⚠️  数据库中没有收益分享数据');
      console.log('需要执行 SQL 文件插入数据\n');
      connection.release();
      return;
    }
    
    // 查看前5条数据
    const [shares] = await connection.query(`
      SELECT id, user_id, bank_name, amount, rate, profit, 
             created_at, status, likes_count, comments_count
      FROM profit_shares 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    
    console.log('📋 最新的5条收益分享:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    shares.forEach((share, index) => {
      console.log(`${index + 1}. ID: ${share.id}`);
      console.log(`   用户ID: ${share.user_id}`);
      console.log(`   银行: ${share.bank_name}`);
      console.log(`   金额: ¥${share.amount.toLocaleString()}`);
      console.log(`   利率: ${share.rate}%`);
      console.log(`   收益: ¥${share.profit}`);
      console.log(`   状态: ${share.status}`);
      console.log(`   点赞: ${share.likes_count} | 评论: ${share.comments_count}`);
      console.log(`   创建时间: ${share.created_at}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    });
    
    connection.release();
    console.log('\n✓ 检查完成');
    
  } catch (error) {
    console.error('❌ 检查失败:', error.message);
  } finally {
    process.exit(0);
  }
}

checkProfitShares();