-- 收益分享表
CREATE TABLE IF NOT EXISTS `profit_shares` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `user_id` INT NOT NULL COMMENT '用户ID',
  `type` ENUM('independent_group', 'special_forces', 'normal') NOT NULL COMMENT '类型：独立团、特种兵、普通存款',
  `group_id` INT COMMENT '独立团ID（type为independent_group时）',
  `special_id` INT COMMENT '特种兵申请ID（type为special_forces时）',
  `bank_name` VARCHAR(50) COMMENT '银行名称',
  `product_type` VARCHAR(20) COMMENT '产品类型',
  `amount` DECIMAL(15,2) NOT NULL COMMENT '存款金额',
  `rate` DECIMAL(5,2) NOT NULL COMMENT '利率',
  `term` VARCHAR(20) COMMENT '存款期限',
  `profit` DECIMAL(15,2) NOT NULL COMMENT '收益金额',
  `profit_days` INT COMMENT '收益天数',
  `image_url` VARCHAR(255) COMMENT '收益截图URL',
  `content` TEXT COMMENT '分享内容',
  `is_anonymous` TINYINT DEFAULT 0 COMMENT '是否匿名',
  `likes_count` INT DEFAULT 0 COMMENT '点赞数',
  `comments_count` INT DEFAULT 0 COMMENT '评论数',
  `views_count` INT DEFAULT 0 COMMENT '浏览数',
  `status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending' COMMENT '审核状态',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_type` (`type`),
  INDEX `idx_status` (`status`),
  INDEX `idx_created_at` (`created_at`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收益分享表';

-- 收益分享点赞表
CREATE TABLE IF NOT EXISTS `profit_share_likes` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `share_id` INT NOT NULL COMMENT '分享ID',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_share_user` (`share_id`, `user_id`),
  INDEX `idx_share_id` (`share_id`),
  INDEX `idx_user_id` (`user_id`),
  FOREIGN KEY (`share_id`) REFERENCES `profit_shares`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收益分享点赞表';

-- 收益分享评论表
CREATE TABLE IF NOT EXISTS `profit_share_comments` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `share_id` INT NOT NULL COMMENT '分享ID',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `parent_id` INT DEFAULT 0 COMMENT '父评论ID（0表示一级评论）',
  `reply_to_user_id` INT COMMENT '回复的用户ID',
  `content` TEXT NOT NULL COMMENT '评论内容',
  `likes_count` INT DEFAULT 0 COMMENT '点赞数',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_share_id` (`share_id`),
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_parent_id` (`parent_id`),
  INDEX `idx_created_at` (`created_at`),
  FOREIGN KEY (`share_id`) REFERENCES `profit_shares`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收益分享评论表';

-- 收益分享评论点赞表
CREATE TABLE IF NOT EXISTS `profit_share_comment_likes` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `comment_id` INT NOT NULL COMMENT '评论ID',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_comment_user` (`comment_id`, `user_id`),
  INDEX `idx_comment_id` (`comment_id`),
  INDEX `idx_user_id` (`user_id`),
  FOREIGN KEY (`comment_id`) REFERENCES `profit_share_comments`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收益分享评论点赞表';
