class SocialDataService {
  constructor() {
    this.userNames = [
      '张伟', '李娜', '王芳', '刘洋', '陈静',
      '杨强', '赵敏', '孙丽', '周杰', '吴磊',
      '郑婷', '王磊', '李明', '张丽', '刘强',
      '陈伟', '杨丽', '赵芳', '孙强', '周敏',
      '吴婷', '郑磊', '王杰', '李强', '张敏',
      '刘芳', '陈丽', '杨婷', '赵磊', '孙伟',
      '小明同学', '理财小能手', '存钱达人', '银行小助手', '财富自由之路',
      '投资小白', '理财小菜鸟', '存钱罐', '理财日记', '财富积累',
      '小资生活', '理财新手', '存钱小能手', '银行理财', '财富增长',
      '理财达人', '存钱计划', '小理财', '财富管理', '理财笔记',
      '存钱小记', '银行小贴士', '财富小助手', '理财小知识', '存钱小技巧',
      '银行小知识', '财富小技巧', '理财小贴士', '存钱小知识', '理财小助手'
    ];

    this.avatars = [];
    for (let i = 0; i < 30; i++) {
      this.avatars.push(`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 1}`);
    }

    this.postContents = [
      '今天去招商银行存了5万定期，1年期利率1.30%，比国有大行高不少，感觉赚到了！😄',
      '最近在研究理财，发现微众银行的活钱理财利率4.95%真的太香了，随时可取，比余额宝高多了~',
      '对比了好多家银行的利率，发现网商银行的活期也不错，1.64%的利率，而且操作方便，推荐给大家！',
      '兴业银行的美元存款利率3.10%，有美元的朋友可以考虑一下，比存人民币划算💰',
      '今天发现长沙银行的利率不错，1年期1.30%，而且服务态度很好，柜员小姐姐很耐心',
      '恒丰银行的5年期定存利率1.80%，是目前看到比较高的，长期存钱的朋友可以看看，打算给娃存教育基金',
      '浦发银行的活钱理财1.65%，虽然不是最高，但是银行信誉好，比较放心，爸妈的钱都放这',
      '中信银行的活期1.68%，在股份制银行里算不错的，而且APP体验很好，操作很流畅',
      '民生银行的6个月定存1.30%，短期理财不错的选择，流动性好，年底可能要买房，先放这',
      '光大银行的5年期定存1.75%，长期存款可以考虑，比国有大行高，给父母养老钱存这个',
      '平安银行的活期1.96%，在股份制银行里算高的，而且有很多优惠活动，上周还送了积分',
      '华夏银行的1年期定存1.30%，利率还可以，而且网点多，方便，家门口就有一家',
      '北京银行的活期1.38%，城商行里算不错的，服务态度好，排队时间短',
      '浙商银行的2年期定存1.30%，利率还可以，而且有很多理财产品，经理推荐了一个不错的',
      '渤海银行的3年期定存1.90%，是目前看到比较高的，长期存钱可以考虑，准备结婚用',
      '宁波银行的1年期定存1.30%，城商行里算不错的，而且有很多优惠活动，新开户送礼品',
      '上海银行的6个月定存1.40%，短期理财不错的选择，而且服务态度好，VIP室环境不错',
      '成都银行的5年期定存1.85%，是目前看到比较高的，长期存钱可以考虑，给儿子存首付',
      '三湘银行的2年期定存2.00%，利率很高，推荐给大家，刚存了10万进去',
      '工商银行的活期虽然只有1.20%，但是大银行信誉好，安全第一，工资卡就在这',
      '建设银行的1年期定存1.10%，虽然利率不高，但是大银行放心，爸妈只信大银行',
      '农业银行的6个月定存0.85%，利率不高，但是网点多，方便，老家镇上就有',
      '中国银行的1年期定存0.95%，大银行信誉好，安全第一，外汇业务方便',
      '交通银行的3年期定存1.25%，虽然不是最高，但是大银行放心，信用卡还款方便',
      '邮储银行的5年期定存1.60%，国有大行里算不错的，推荐给大家，农村网点多',
      '兴业银行的3年期定存1.75%，股份制银行里算高的，推荐给大家，朋友推荐的',
      '广发银行的3年期定存1.70%，利率还可以，而且有很多优惠活动，信用卡积分兑换不错',
      '网商银行的2年期定存1.60%，互联网银行操作方便，推荐给大家，支付宝里就能操作'
    ];

    this.postImages = [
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
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null
    ];

    this.postTypes = [
      'hot', 'hot', 'hot', 'hot', 'hot',
      'hot', 'hot', 'hot', 'hot', 'hot',
      'recommend', 'recommend', 'recommend', 'recommend', 'recommend',
      'recommend', 'recommend', 'recommend', 'recommend', 'recommend',
      'latest', 'latest', 'latest', 'latest', 'latest',
      'latest', 'latest', 'latest'
    ];

    this.comments = [
      '确实不错，我也去存了',
      '利率确实比国有大行高',
      '微众银行真的很方便',
      '有风险吗？',
      '推荐！',
      '我也发现了',
      '利率确实不错',
      '大银行更放心',
      '存了10万，体验很好',
      '谢谢分享',
      '这个利率真的高',
      '我也去了解一下',
      '安全第一',
      '收益不错',
      '推荐给大家',
      '确实如此',
      '利率还可以',
      '长期存可以考虑',
      '短期理财不错',
      '服务态度好',
      '网点多，方便',
      '互联网银行操作方便',
      '有很多优惠活动',
      '比余额宝高多了',
      '随时可取很方便',
      '信誉好，放心',
      '强烈推荐',
      '赚到了',
      '这个利率能保持多久啊？',
      '起存金额是多少？',
      '手机银行能操作吗？',
      '本金安全吗？',
      '利息怎么算的？',
      '到期自动续存吗？',
      '外地能存吗？',
      '利息什么时候到账？',
      '有其他费用吗？',
      '周末能办理吗？',
      '需要带什么证件？',
      '可以代办吗？',
      '有额度限制吗？',
      '支持哪些银行卡？',
      '利息是按月还是按年？',
      '可以自动转存吗？',
      '有短信提醒吗？',
      '可以部分提前支取吗？',
      '利息税怎么算？',
      '有其他优惠活动吗？',
      '可以在线开户吗？',
      '需要绑定手机号吗？',
      '支持哪些支付方式？',
      '有理财经理吗？',
      '这个产品适合长期持有吗？',
      '本金有保障吗？',
      '利息怎么发放？',
      '有其他类似产品吗？',
      '可以组合购买吗？',
      '有最低持有期吗？',
      '到期后自动到账吗？',
      '有手续费吗？',
      '可以多次存入吗？',
      '支持跨行转账吗？',
      '利息可以复利吗？',
      '可以随时查看收益吗？',
      '有风险评级吗？',
      '适合什么人群？',
      '这个产品安全吗？',
      '可以提前终止吗？',
      '可以设置提醒吗？',
      '这个利率能保持多久？',
      '有其他优惠活动吗？',
      '可以在线开户吗？',
      '需要绑定手机号吗？',
      '支持哪些支付方式？',
      '可以设置自动转出吗？',
      '有理财经理吗？',
      '可以咨询客服吗？',
      '这个产品适合长期持有吗？',
      '有风险提示吗？',
      '本金有保障吗？',
      '可以提前终止吗？',
      '利息怎么发放？',
      '有其他类似产品吗？',
      '可以组合购买吗？',
      '有最低持有期吗？',
      '到期后自动到账吗？',
      '有手续费吗？',
      '可以多次存入吗？',
      '有额度限制吗？',
      '支持跨行转账吗？',
      '可以设置自动续存吗？',
      '利息可以复利吗？',
      '有其他收益方式吗？',
      '可以随时查看收益吗？',
      '有风险评级吗？',
      '适合什么人群？',
      '有投资建议吗？',
      '可以咨询专业人士吗？',
      '有其他类似产品吗？',
      '这个利率能保持多久啊？',
      '起存金额是多少？',
      '手机银行能操作吗？',
      '本金安全吗？',
      '利息怎么算的？',
      '到期自动续存吗？',
      '外地能存吗？',
      '利息什么时候到账？',
      '有其他费用吗？',
      '周末能办理吗？',
      '需要带什么证件？',
      '可以代办吗？',
      '有额度限制吗？',
      '支持哪些银行卡？',
      '利息是按月还是按年？',
      '可以自动转存吗？',
      '有短信提醒吗？',
      '可以部分提前支取吗？',
      '利息税怎么算？',
      '有其他优惠活动吗？',
      '可以在线开户吗？',
      '需要绑定手机号吗？',
      '支持哪些支付方式？',
      '有理财经理吗？',
      '这个产品适合长期持有吗？',
      '本金有保障吗？',
      '利息怎么发放？',
      '有其他类似产品吗？',
      '可以组合购买吗？',
      '有最低持有期吗？',
      '到期后自动到账吗？',
      '有手续费吗？',
      '可以多次存入吗？',
      '支持跨行转账吗？',
      '利息可以复利吗？',
      '可以随时查看收益吗？',
      '有风险评级吗？',
      '适合什么人群？',
      '这个产品安全吗？',
      '可以提前终止吗？',
      '可以设置提醒吗？',
      '这个利率能保持多久？',
      '有其他优惠活动吗？',
      '可以在线开户吗？',
      '需要绑定手机号吗？',
      '支持哪些支付方式？',
      '可以设置自动转出吗？',
      '有理财经理吗？',
      '可以咨询客服吗？',
      '这个产品适合长期持有吗？',
      '有风险提示吗？',
      '本金有保障吗？',
      '可以提前终止吗？',
      '利息怎么发放？',
      '有其他类似产品吗？',
      '可以组合购买吗？',
      '有最低持有期吗？',
      '可以设置提醒吗？',
      '到期后自动到账吗？',
      '有手续费吗？',
      '可以多次存入吗？',
      '有额度限制吗？',
      '支持跨行转账吗？',
      '可以设置自动续存吗？',
      '利息可以复利吗？',
      '有其他收益方式吗？',
      '可以随时查看收益吗？',
      '有风险评级吗？',
      '适合什么人群？',
      '有投资建议吗？',
      '可以咨询专业人士吗？',
      '有其他类似产品吗？'
    ];

    this.posts = null;
    this.initializePosts();
  }

  initializePosts() {
    this.posts = [];
    const today = new Date();

    for (let i = 0; i < 28; i++) {
      const userId = i + 1;
      const userName = this.userNames[Math.floor(Math.random() * this.userNames.length)];
      const avatar = this.avatars[Math.floor(Math.random() * this.avatars.length)];
      const content = this.postContents[i];
      const images = this.postImages[i];
      const type = this.postTypes[i];

      const likes = Math.floor(Math.random() * 50) + 5;
      const comments = Math.floor(Math.random() * 20) + 2;
      const shares = Math.floor(Math.random() * 10);
      const views = Math.floor(Math.random() * 200) + 20;

      const createdAt = new Date(today);
      createdAt.setDate(today.getDate() - (27 - i));

      const postComments = [];
      const commentCount = Math.min(comments, 10);
      
      for (let j = 0; j < commentCount; j++) {
        const commentUserId = (j % 10) + 1;
        const commentUserName = this.userNames[Math.floor(Math.random() * this.userNames.length)];
        const commentAvatar = this.avatars[Math.floor(Math.random() * this.avatars.length)];
        
        postComments.push({
          id: (i * 100) + j + 1,
          user_id: commentUserId,
          post_id: i + 1,
          content: this.comments[j % this.comments.length],
          parent_id: 0,
          reply_to_user_id: null,
          likes: Math.floor(Math.random() * 10),
          created_at: new Date(createdAt.getTime() + (j + 1) * 3600000),
          updated_at: new Date(createdAt.getTime() + (j + 1) * 3600000),
          nickname: commentUserName,
          avatar: commentAvatar,
          is_vip: Math.random() > 0.7 ? 1 : 0
        });
      }

      this.posts.push({
        id: i + 1,
        user_id: userId,
        content: content,
        images: images,
        type: type,
        likes: likes,
        comments: comments,
        shares: shares,
        views: views,
        status: 'published',
        created_at: createdAt,
        updated_at: createdAt,
        nickname: userName,
        avatar: avatar,
        is_vip: Math.random() > 0.7 ? 1 : 0,
        like_count: likes,
        comment_count: comments,
        user_likes: [],
        comments_data: postComments
      });
    }

    console.log(`初始化了${this.posts.length}条社区帖子数据`);
  }

  getPosts(type = null, page = 1, limit = 20) {
    let filteredPosts = this.posts;

    if (type) {
      filteredPosts = this.posts.filter(post => post.type === type);
    }

    const offset = (page - 1) * limit;
    const paginatedPosts = filteredPosts.slice(offset, offset + limit);

    const postsWithComments = paginatedPosts.map(post => ({
      ...post,
      comments: post.comments_data || []
    }));

    return {
      posts: postsWithComments,
      total: filteredPosts.length,
      page: parseInt(page),
      limit: parseInt(limit)
    };
  }

  getPostById(postId) {
    const post = this.posts.find(p => p.id === parseInt(postId));
    if (post) {
      return {
        ...post,
        comments: post.comments_data || []
      };
    }
    return null;
  }

  getPostComments(postId, page = 1, limit = 20) {
    const post = this.posts.find(p => p.id === parseInt(postId));
    if (!post) {
      return {
        comments: [],
        total: 0,
        page: parseInt(page),
        limit: parseInt(limit)
      };
    }

    const offset = (page - 1) * limit;
    const paginatedComments = (post.comments_data || []).slice(offset, offset + limit);

    return {
      comments: paginatedComments,
      total: (post.comments_data || []).length,
      page: parseInt(page),
      limit: parseInt(limit)
    };
  }

  toggleLike(postId, userId) {
    const post = this.posts.find(p => p.id === parseInt(postId));
    if (!post) {
      return null;
    }

    const userLikedIndex = post.user_likes.findIndex(id => id === userId);
    let liked = false;

    if (userLikedIndex === -1) {
      post.user_likes.push(userId);
      post.likes += 1;
      post.like_count += 1;
      liked = true;
    } else {
      post.user_likes.splice(userLikedIndex, 1);
      post.likes -= 1;
      post.like_count -= 1;
      liked = false;
    }

    return {
      liked,
      likes: post.likes,
      like_count: post.like_count
    };
  }

  getStats() {
    return {
      postCount: Math.floor(Math.random() * 50) + 10,
      likeCount: Math.floor(Math.random() * 200) + 50,
      followerCount: Math.floor(Math.random() * 100) + 20
    };
  }
}

module.exports = new SocialDataService();
