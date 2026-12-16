const pool = require('../utils/db');

const userNames = [
  '理财小达人', '存款达人', '银行小助手', '理财新手', '存款专家',
  '银行老司机', '理财高手', '存款达人', '银行小管家', '理财达人',
  '存款新手', '银行小能手', '理财专家', '存款高手', '银行小达人',
  '理财小能手', '存款专家', '银行小高手', '理财达人', '存款小能手',
  '银行小专家', '理财高手', '存款达人', '银行小助手', '理财新手',
  '存款小达人', '银行小专家', '理财小能手'
];

const avatars = [];
for (let i = 0; i < 30; i++) {
  avatars.push(`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 1}`);
}

const postContents = [
  '今天去工商银行存了10万定期，3年期利率3.25%，感觉还不错！大家觉得怎么样？',
  '分享一下我的理财心得：不要把所有钱都放在一个篮子里，分散投资才是王道。',
  '农业银行的活期存款虽然利率不高，但胜在方便，随时可以取用。',
  '建设银行的理财产品收益还可以，但是起购金额有点高，得攒攒钱才行。',
  '中国银行的外币汇率不错，有外汇需求的朋友可以关注一下。',
  '交通银行的信用卡优惠活动很多，经常有满减活动，很划算。',
  '招商银行的网上银行体验最好，操作简单，功能齐全。',
  '浦发银行的定期存款利率比其他大银行高一点点，可以考虑。',
  '兴业银行的理财产品种类多，选择空间大，适合不同需求的投资者。',
  '民生银行的VIP服务不错，有专属客户经理，服务态度很好。',
  '华夏银行的手机银行APP很好用，界面简洁，功能强大。',
  '平安银行的保险理财产品收益稳定，适合长期投资。',
  '光大银行的定期存款利率适中，而且网点多，办理方便。',
  '中信银行的信用卡积分兑换很划算，经常有活动。',
  '广发银行的理财产品收益还可以，但是风险提示不够明显。',
  '邮储银行的网点最多，即使在小县城也能找到，很方便。',
  '浙商银行的理财产品创新性强，有些产品很有特色。',
  '渤海银行的定期存款利率比较高，但是网点少，不太方便。',
  '恒丰银行的理财产品种类丰富，但是收益一般。',
  '北京银行的本地化服务做得好，适合北京地区的用户。',
  '上海银行的理财产品收益不错，而且门槛低，适合新手。',
  '江苏银行的定期存款利率比国有银行高，可以考虑。',
  '宁波银行的理财产品创新性强，有些产品很有特色。',
  '南京银行的VIP服务不错，有专属客户经理。',
  '杭州银行的理财产品收益还可以，但是风险提示不够明显。',
  '徽商银行的定期存款利率适中，而且网点多。',
  '成都银行的本地化服务做得好，适合成都地区的用户。',
  '重庆银行的理财产品收益不错，而且门槛低。',
  '西安银行的定期存款利率比国有银行高，可以考虑。'
];

const postImages = [
  null,
  null,
  null,
  null,
  null,
  null,
  null,
  null,
  null,
  null,
  ['https://example.com/images/bank1.jpg'],
  ['https://example.com/images/bank2.jpg'],
  ['https://example.com/images/bank3.jpg'],
  ['https://example.com/images/bank4.jpg'],
  ['https://example.com/images/bank5.jpg'],
  ['https://example.com/images/bank6.jpg'],
  ['https://example.com/images/bank7.jpg'],
  ['https://example.com/images/bank8.jpg'],
  ['https://example.com/images/bank9.jpg'],
  ['https://example.com/images/bank10.jpg'],
  ['https://example.com/images/bank1.jpg', 'https://example.com/images/bank2.jpg'],
  ['https://example.com/images/bank3.jpg', 'https://example.com/images/bank4.jpg'],
  ['https://example.com/images/bank5.jpg', 'https://example.com/images/bank6.jpg'],
  ['https://example.com/images/bank7.jpg', 'https://example.com/images/bank8.jpg'],
  ['https://example.com/images/bank9.jpg', 'https://example.com/images/bank10.jpg'],
  ['https://example.com/images/bank1.jpg', 'https://example.com/images/bank2.jpg', 'https://example.com/images/bank3.jpg'],
  ['https://example.com/images/bank4.jpg', 'https://example.com/images/bank5.jpg', 'https://example.com/images/bank6.jpg'],
  ['https://example.com/images/bank7.jpg', 'https://example.com/images/bank8.jpg', 'https://example.com/images/bank9.jpg']
];

const postTypes = ['normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'hot', 'hot', 'hot', 'hot', 'hot', 'recommend', 'recommend', 'recommend'];

async function generatePosts() {
  try {
    const connection = await pool.getConnection();
    
    console.log('开始生成28条社区帖子数据...\n');
    
    for (let i = 0; i < 28; i++) {
      const userId = i + 1;
      const userName = userNames[i % userNames.length];
      const avatar = avatars[i % avatars.length];
      const content = postContents[i];
      const images = postImages[i];
      const type = postTypes[i];
      
      const likes = Math.floor(Math.random() * 50);
      const comments = Math.floor(Math.random() * 20);
      const shares = Math.floor(Math.random() * 10);
      const views = Math.floor(Math.random() * 200);
      
      const createdAt = new Date(Date.now() - (27 - i) * 24 * 60 * 60 * 1000);
      
      const [result] = await connection.query(
        'INSERT INTO posts (user_id, content, images, type, likes, comments, shares, views, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [userId, content, images ? JSON.stringify(images) : null, type, likes, comments, shares, views, 'published', createdAt]
      );
      
      const postId = result.insertId;
      
      console.log(`✓ 生成第${i + 1}条帖子: ${userName} - ${type} - 点赞:${likes} 评论:${comments}`);
      
      await connection.query(
        'INSERT INTO users (id, openid, nickname, avatar, is_vip) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nickname = ?, avatar = ?',
        [userId, `openid_${userId}`, userName, avatar, Math.random() > 0.7 ? 1 : 0, userName, avatar]
      );
      
      const likeCount = Math.floor(Math.random() * likes);
      for (let j = 0; j < likeCount; j++) {
        const likeUserId = Math.floor(Math.random() * 28) + 1;
        if (likeUserId !== userId) {
          try {
            await connection.query(
              'INSERT INTO post_likes (user_id, post_id, created_at) VALUES (?, ?, ?)',
              [likeUserId, postId, new Date(createdAt.getTime() + Math.random() * (Date.now() - createdAt.getTime()))]
            );
          } catch (err) {
          }
        }
      }
      
      const commentCount = Math.floor(Math.random() * comments);
      const commentContents = [
        '说得对！',
        '我也这么觉得',
        '学习了',
        '感谢分享',
        '很有帮助',
        '我也想试试',
        '确实如此',
        '赞同',
        '好主意',
        '受教了'
      ];
      
      for (let j = 0; j < commentCount; j++) {
        const commentUserId = Math.floor(Math.random() * 28) + 1;
        const commentContent = commentContents[Math.floor(Math.random() * commentContents.length)];
        const commentCreatedAt = new Date(createdAt.getTime() + Math.random() * (Date.now() - createdAt.getTime()));
        
        try {
          const [commentResult] = await connection.query(
            'INSERT INTO post_comments (user_id, post_id, content, likes, created_at) VALUES (?, ?, ?, ?, ?)',
            [commentUserId, postId, commentContent, Math.floor(Math.random() * 10), commentCreatedAt]
          );
          
          const commentId = commentResult.insertId;
          
          const commentLikeCount = Math.floor(Math.random() * 5);
          for (let k = 0; k < commentLikeCount; k++) {
            const commentLikeUserId = Math.floor(Math.random() * 28) + 1;
            if (commentLikeUserId !== commentUserId) {
              try {
                await connection.query(
                  'INSERT INTO post_comment_likes (user_id, comment_id, created_at) VALUES (?, ?, ?)',
                  [commentLikeUserId, commentId, new Date(commentCreatedAt.getTime() + Math.random() * (Date.now() - commentCreatedAt.getTime()))]
                );
              } catch (err) {
              }
            }
          }
        } catch (err) {
        }
      }
    }
    
    console.log('\n✓ 成功生成28条社区帖子数据！');
    console.log('✓ 包含点赞和评论数据');
    
    connection.release();
  } catch (error) {
    console.error('生成数据失败:', error);
  } finally {
    process.exit(0);
  }
}

generatePosts();