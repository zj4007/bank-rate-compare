-- 存款技巧教学文章表
CREATE TABLE IF NOT EXISTS savings_tutorials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL COMMENT '文章标题',
  subtitle VARCHAR(300) COMMENT '文章副标题',
  cover_image VARCHAR(500) COMMENT '封面图片',
  category VARCHAR(50) DEFAULT 'general' COMMENT '分类：general-通用, beginner-新手, advanced-进阶',
  content TEXT NOT NULL COMMENT '文章内容（富文本或Markdown）',
  summary VARCHAR(500) COMMENT '文章摘要',
  tags VARCHAR(200) COMMENT '标签，逗号分隔',
  author VARCHAR(100) DEFAULT '系统' COMMENT '作者',
  author_avatar VARCHAR(500) COMMENT '作者头像',
  video_url VARCHAR(500) COMMENT '视频链接',
  reading_time INT DEFAULT 5 COMMENT '预计阅读时间（分钟）',
  difficulty VARCHAR(20) DEFAULT 'easy' COMMENT '难度：easy-简单, medium-中等, hard-困难',
  views INT DEFAULT 0 COMMENT '阅读量',
  likes INT DEFAULT 0 COMMENT '点赞数',
  shares INT DEFAULT 0 COMMENT '分享数',
  is_featured BOOLEAN DEFAULT FALSE COMMENT '是否精选',
  is_published BOOLEAN DEFAULT TRUE COMMENT '是否发布',
  sort_order INT DEFAULT 0 COMMENT '排序权重',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_featured (is_featured),
  INDEX idx_published (is_published),
  INDEX idx_sort (sort_order),
  INDEX idx_views (views),
  INDEX idx_likes (likes)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='存款技巧教学文章表';

-- 教学文章点赞记录表
CREATE TABLE IF NOT EXISTS tutorial_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tutorial_id INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_tutorial (user_id, tutorial_id),
  INDEX idx_user_id (user_id),
  INDEX idx_tutorial_id (tutorial_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (tutorial_id) REFERENCES savings_tutorials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='教学文章点赞记录表';

-- 教学文章阅读记录表
CREATE TABLE IF NOT EXISTS tutorial_reads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  tutorial_id INT NOT NULL,
  read_time INT DEFAULT 0 COMMENT '阅读时长（秒）',
  completed BOOLEAN DEFAULT FALSE COMMENT '是否读完',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_tutorial_id (tutorial_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (tutorial_id) REFERENCES savings_tutorials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='教学文章阅读记录表';

-- 完善用户互动论坛表结构
-- 帖子表（如果不存在则创建）
CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  content TEXT NOT NULL COMMENT '帖子内容',
  images TEXT COMMENT '图片列表，JSON格式',
  type VARCHAR(50) DEFAULT 'normal' COMMENT '帖子类型：normal-普通, question-提问, share-分享, discussion-讨论',
  product_id INT COMMENT '关联的产品ID',
  product_type VARCHAR(50) COMMENT '产品类型：current, fixed, certificate, usd',
  product_name VARCHAR(200) COMMENT '产品名称',
  bank_name VARCHAR(100) COMMENT '银行名称',
  status VARCHAR(20) DEFAULT 'published' COMMENT '状态：draft-草稿, published-已发布, deleted-已删除',
  is_pinned BOOLEAN DEFAULT FALSE COMMENT '是否置顶',
  is_hot BOOLEAN DEFAULT FALSE COMMENT '是否热门',
  views INT DEFAULT 0 COMMENT '浏览量',
  likes INT DEFAULT 0 COMMENT '点赞数',
  comments INT DEFAULT 0 COMMENT '评论数',
  shares INT DEFAULT 0 COMMENT '分享数',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_type (type),
  INDEX idx_status (status),
  INDEX idx_pinned (is_pinned),
  INDEX idx_hot (is_hot),
  INDEX idx_created_at (created_at),
  INDEX idx_likes (likes),
  INDEX idx_views (views),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='帖子表';

-- 帖子点赞表（如果不存在则创建）
CREATE TABLE IF NOT EXISTS post_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  post_id INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_post (user_id, post_id),
  INDEX idx_user_id (user_id),
  INDEX idx_post_id (post_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='帖子点赞表';

-- 帖子评论表（如果不存在则创建）
CREATE TABLE IF NOT EXISTS post_comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  post_id INT NOT NULL,
  content TEXT NOT NULL COMMENT '评论内容',
  parent_id INT DEFAULT 0 COMMENT '父评论ID，0表示顶级评论',
  reply_to_user_id INT COMMENT '回复的用户ID',
  likes INT DEFAULT 0 COMMENT '点赞数',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_post_id (post_id),
  INDEX idx_parent_id (parent_id),
  INDEX idx_created_at (created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='帖子评论表';

-- 用户关注表
CREATE TABLE IF NOT EXISTS user_follows (
  id INT AUTO_INCREMENT PRIMARY KEY,
  follower_id INT NOT NULL COMMENT '关注者ID',
  following_id INT NOT NULL COMMENT '被关注者ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_follow (follower_id, following_id),
  INDEX idx_follower_id (follower_id),
  INDEX idx_following_id (following_id),
  FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户关注表';

-- 帖子收藏表
CREATE TABLE IF NOT EXISTS post_favorites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  post_id INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_post (user_id, post_id),
  INDEX idx_user_id (user_id),
  INDEX idx_post_id (post_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='帖子收藏表';

-- 帖子分享记录表
CREATE TABLE IF NOT EXISTS post_shares (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  post_id INT NOT NULL,
  platform VARCHAR(50) COMMENT '分享平台：wechat-微信, moments-朋友圈, qq-QQ',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_post_id (post_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='帖子分享记录表';

-- 帖子举报表
CREATE TABLE IF NOT EXISTS post_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL COMMENT '举报人ID',
  post_id INT NOT NULL COMMENT '被举报帖子ID',
  reason VARCHAR(50) NOT NULL COMMENT '举报原因：spam-垃圾信息, inappropriate-不当内容, fake-虚假信息, other-其他',
  description TEXT COMMENT '举报描述',
  status VARCHAR(20) DEFAULT 'pending' COMMENT '处理状态：pending-待处理, processing-处理中, resolved-已解决, rejected-已驳回',
  handled_by INT COMMENT '处理人ID',
  handled_at DATETIME COMMENT '处理时间',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_post_id (post_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='帖子举报表';
