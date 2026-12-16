const pool = require('../utils/db');

const userNames = [
  '理财达人', '投资小白', '稳健理财', '收益先锋', '财富增长',
  '存款专家', '利率猎人', '资产配置', '财务自由', '投资高手',
  '稳健增长', '理财新手', '财富积累', '利率追求者', '存款达人',
  '理财专家', '投资顾问', '收益最大化', '资产增值', '财富管理',
  '利率达人', '存款高手', '理财高手', '投资达人', '财富达人',
  '收益达人', '稳健投资', '理财顾问'
];

const avatars = [];
for (let i = 0; i < 30; i++) {
  avatars.push(`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 1}`);
}

const bankImages = [
  'https://example.com/images/icbc_profit.png',
  'https://example.com/images/abc_profit.png',
  'https://example.com/images/boc_profit.png',
  'https://example.com/images/ccb_profit.png',
  'https://example.com/images/comm_profit.png',
  'https://example.com/images/psbc_profit.png',
  'https://example.com/images/cmb_profit.png',
  'https://example.com/images/spdb_profit.png',
  'https://example.com/images/citic_profit.png',
  'https://example.com/images/ceb_profit.png'
];

const bankNames = [
  '工商银行', '农业银行', '中国银行', '建设银行', '交通银行',
  '邮储银行', '招商银行', '浦发银行', '中信银行', '光大银行'
];

const textOnlyShares = [
  '今天收到了银行利息，太开心了！存了10万定期，三个月就赚了1200多，比放在余额宝强多了。',
  '分享我的理财心得：选择大银行虽然利率低一点，但更安全。这次存了5万定期，收益很稳定。',
  '终于等到利率上涨了，赶紧存了20万定期，一年能赚8000多，感觉赚到了！',
  '理财小白第一次尝试定期存款，存了3万试试水，没想到收益还不错，准备继续加仓。',
  '对比了好几家银行，最后选择了这家，利率虽然不是最高，但服务好，存了8万很放心。',
  '定期存款真的太适合我了，不用天天盯着市场，到期自动到账，省心省力。',
  '这次存了15万定期，一年期利率2.8%，算下来能赚4200，比之前存的银行高了不少。',
  '分享一个存钱小技巧：把每个月的工资分成几部分，一部分存定期，一部分应急，这样既能存钱又不会影响生活。',
  '定期存款虽然收益不算最高，但胜在稳定，对于我这种风险厌恶型投资者来说刚刚好。',
  '今天去银行存钱，客户经理给我推荐了一个新产品，利率比普通定期高0.2%，果断存了10万。'
];

const imageOnlyShares = [
  '晒一下我的收益截图，存了10万定期，三个月赚了1200多，感觉还不错！',
  '分享我的理财成果，这次存了15万定期，一年期，收益很稳定。',
  '定期存款到账了，虽然不算多，但积少成多，继续加油！',
  '今天收到了银行利息，太开心了！存了20万定期，一年赚了6000多。',
  '理财小白第一次尝试定期存款，存了5万试试水，没想到收益还不错。'
];

const textAndImageShares = [
  { text: '今天收到了银行利息，太开心了！存了10万定期，三个月就赚了1200多。', imageText: '晒一下我的收益截图，存了10万定期，三个月赚了1200多，感觉还不错！' },
  { text: '分享我的理财心得：选择大银行虽然利率低一点，但更安全。', imageText: '分享我的理财成果，这次存了15万定期，一年期，收益很稳定。' },
  { text: '终于等到利率上涨了，赶紧存了20万定期，一年能赚8000多。', imageText: '定期存款到账了，虽然不算多，但积少成多，继续加油！' },
  { text: '理财小白第一次尝试定期存款，存了3万试试水，没想到收益还不错。', imageText: '今天收到了银行利息，太开心了！存了20万定期，一年赚了6000多。' },
  { text: '对比了好几家银行，最后选择了这家，利率虽然不是最高，但服务好。', imageText: '理财小白第一次尝试定期存款，存了5万试试水，没想到收益还不错。' },
  { text: '定期存款真的太适合我了，不用天天盯着市场，到期自动到账。', imageText: '晒一下我的收益截图，存了10万定期，三个月赚了1200多，感觉还不错！' },
  { text: '这次存了15万定期，一年期利率2.8%，算下来能赚4200。', imageText: '分享我的理财成果，这次存了15万定期，一年期，收益很稳定。' },
  { text: '分享一个存钱小技巧：把每个月的工资分成几部分，一部分存定期。', imageText: '定期存款到账了，虽然不算多，但积少成多，继续加油！' },
  { text: '定期存款虽然收益不算最高，但胜在稳定，对于我这种风险厌恶型投资者来说刚刚好。', imageText: '今天收到了银行利息，太开心了！存了20万定期，一年赚了6000多。' },
  { text: '今天去银行存钱，客户经理给我推荐了一个新产品，利率比普通定期高0.2%。', imageText: '理财小白第一次尝试定期存款，存了5万试试水，没想到收益还不错。' },
  { text: '存定期一定要选对时间，现在利率还不错，赶紧存了12万。', imageText: '晒一下我的收益截图，存了10万定期，三个月赚了1200多，感觉还不错！' },
  { text: '定期存款到期后一定要及时处理，不然会自动按活期利率计算。', imageText: '分享我的理财成果，这次存了15万定期，一年期，收益很稳定。' },
  { text: '这次存了7万定期，三个月期，虽然期限短但利率也不低。', imageText: '定期存款到账了，虽然不算多，但积少成多，继续加油！' }
];

const comments = [
  '太棒了！收益不错，我也想去存了',
  '这个利率可以啊，哪家银行呀？',
  '羡慕了，我存的利率才2.5%',
  '定期存款确实稳健，我也喜欢存定期',
  '请问是哪家银行？我也想存',
  '收益不错，继续加油！',
  '存定期确实是个好选择，安全稳定',
  '这个利率比我的高，求分享',
  '我也存了定期，收益还可以',
  '定期存款适合保守型投资者，赞',
  '这个收益很稳定，不错不错',
  '请问存多久？利率多少？',
  '我也想存定期，求推荐银行',
  '收益不错，继续努力存钱',
  '定期存款确实安全，我也存了',
  '这个利率可以接受，我去看看',
  '存定期要选对银行，你选得不错',
  '收益稳定，比理财强多了',
  '我也存了10万，收益差不多',
  '定期存款确实省心，到期自动到账',
  '这个利率比我的高，羡慕了'
];

async function generateProfitShares() {
  try {
    const connection = await pool.getConnection();
    
    console.log('开始生成28条收益分享数据...');
    
    const shares = [];
    let shareId = 1;
    
    for (let i = 0; i < 28; i++) {
      const userId = i + 1;
      const userName = userNames[i % userNames.length];
      const avatar = avatars[i % avatars.length];
      
      let shareData;
      let type;
      
      if (i < 10) {
        type = 'text_only';
        shareData = {
          user_id: userId,
          type: 'normal',
          bank_name: bankNames[i % bankNames.length],
          product_type: '定期存款',
          amount: 30000 + Math.floor(Math.random() * 170000),
          rate: (2.3 + Math.random() * 0.7).toFixed(2),
          term: ['3个月', '6个月', '1年', '2年', '3年'][Math.floor(Math.random() * 5)],
          profit: (100 + Math.random() * 4000).toFixed(2),
          profit_days: 90 + Math.floor(Math.random() * 900),
          image_url: null,
          content: textOnlyShares[i % textOnlyShares.length],
          is_anonymous: Math.random() > 0.7 ? 1 : 0,
          likes_count: Math.floor(Math.random() * 50),
          comments_count: Math.floor(Math.random() * 20),
          views_count: Math.floor(Math.random() * 200),
          status: 'approved'
        };
      } else if (i < 15) {
        type = 'image_only';
        shareData = {
          user_id: userId,
          type: 'normal',
          bank_name: bankNames[i % bankNames.length],
          product_type: '定期存款',
          amount: 30000 + Math.floor(Math.random() * 170000),
          rate: (2.3 + Math.random() * 0.7).toFixed(2),
          term: ['3个月', '6个月', '1年', '2年', '3年'][Math.floor(Math.random() * 5)],
          profit: (100 + Math.random() * 4000).toFixed(2),
          profit_days: 90 + Math.floor(Math.random() * 900),
          image_url: bankImages[i % bankImages.length],
          content: imageOnlyShares[(i - 10) % imageOnlyShares.length],
          is_anonymous: Math.random() > 0.7 ? 1 : 0,
          likes_count: Math.floor(Math.random() * 50),
          comments_count: Math.floor(Math.random() * 20),
          views_count: Math.floor(Math.random() * 200),
          status: 'approved'
        };
      } else {
        type = 'text_and_image';
        const textAndImage = textAndImageShares[(i - 15) % textAndImageShares.length];
        shareData = {
          user_id: userId,
          type: 'normal',
          bank_name: bankNames[i % bankNames.length],
          product_type: '定期存款',
          amount: 30000 + Math.floor(Math.random() * 170000),
          rate: (2.3 + Math.random() * 0.7).toFixed(2),
          term: ['3个月', '6个月', '1年', '2年', '3年'][Math.floor(Math.random() * 5)],
          profit: (100 + Math.random() * 4000).toFixed(2),
          profit_days: 90 + Math.floor(Math.random() * 900),
          image_url: bankImages[i % bankImages.length],
          content: textAndImage.text + '\n\n' + textAndImage.imageText,
          is_anonymous: Math.random() > 0.7 ? 1 : 0,
          likes_count: Math.floor(Math.random() * 50),
          comments_count: Math.floor(Math.random() * 20),
          views_count: Math.floor(Math.random() * 200),
          status: 'approved'
        };
      }
      
      shares.push(shareData);
      console.log(`生成第${i + 1}条分享 (${type}): ${userName} - ${shareData.bank_name} - ${shareData.amount}元 - ${shareData.rate}%`);
    }
    
    console.log('\n开始插入数据到数据库...');
    
    for (let i = 0; i < shares.length; i++) {
      const share = shares[i];
      const sql = `
        INSERT INTO profit_shares (
          user_id, type, bank_name, product_type, amount, rate, term, 
          profit, profit_days, image_url, content, is_anonymous, 
          likes_count, comments_count, views_count, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const values = [
        share.user_id, share.type, share.bank_name, share.product_type, 
        share.amount, share.rate, share.term, share.profit, share.profit_days,
        share.image_url, share.content, share.is_anonymous, share.likes_count,
        share.comments_count, share.views_count, share.status
      ];
      
      await connection.query(sql, values);
      console.log(`插入第${i + 1}条分享成功`);
    }
    
    console.log('\n开始生成点赞数据...');
    
    for (let i = 0; i < shares.length; i++) {
      const share = shares[i];
      const likeCount = Math.floor(Math.random() * 20) + 5;
      
      for (let j = 0; j < likeCount; j++) {
        const userId = Math.floor(Math.random() * 28) + 1;
        if (userId !== share.user_id) {
          const sql = `
            INSERT IGNORE INTO profit_share_likes (share_id, user_id)
            VALUES (?, ?)
          `;
          await connection.query(sql, [i + 1, userId]);
        }
      }
      
      console.log(`第${i + 1}条分享生成了${likeCount}个点赞`);
    }
    
    console.log('\n开始生成评论数据...');
    
    for (let i = 0; i < shares.length; i++) {
      const share = shares[i];
      const commentCount = Math.floor(Math.random() * 10) + 3;
      
      for (let j = 0; j < commentCount; j++) {
        const userId = Math.floor(Math.random() * 28) + 1;
        if (userId !== share.user_id) {
          const sql = `
            INSERT INTO profit_share_comments (
              share_id, user_id, parent_id, content, likes_count
            ) VALUES (?, ?, 0, ?, ?)
          `;
          const likesCount = Math.floor(Math.random() * 10);
          await connection.query(sql, [
            i + 1, userId, comments[Math.floor(Math.random() * comments.length)], likesCount
          ]);
        }
      }
      
      console.log(`第${i + 1}条分享生成了${commentCount}条评论`);
    }
    
    console.log('\n开始生成评论点赞数据...');
    
    const [commentsResult] = await connection.query('SELECT id FROM profit_share_comments');
    for (const comment of commentsResult) {
      const likeCount = Math.floor(Math.random() * 5) + 1;
      
      for (let j = 0; j < likeCount; j++) {
        const userId = Math.floor(Math.random() * 28) + 1;
        const sql = `
          INSERT IGNORE INTO profit_share_comment_likes (comment_id, user_id)
          VALUES (?, ?)
        `;
        await connection.query(sql, [comment.id, userId]);
      }
    }
    
    console.log('\n✅ 数据生成完成！');
    console.log('总计:');
    console.log('- 28条收益分享');
    console.log('- 10条纯文字分享');
    console.log('- 5条纯图片分享');
    console.log('- 13条文字+图片分享');
    console.log('- 随机生成的点赞和评论数据');
    
    connection.release();
  } catch (error) {
    console.error('生成数据失败:', error);
  } finally {
    process.exit(0);
  }
}

generateProfitShares();
