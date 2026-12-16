-- 独立团表
CREATE TABLE IF NOT EXISTS `independent_groups` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL COMMENT '独立团名称',
  `description` TEXT COMMENT '独立团描述',
  `product_type` ENUM('current', 'fixed', 'usd') NOT NULL COMMENT '产品类型',
  `bank_id` INT COMMENT '对接银行ID',
  `bank_name` VARCHAR(50) COMMENT '银行名称',
  `public_rate` DECIMAL(5,2) COMMENT '公开利率',
  `group_rate` DECIMAL(5,2) COMMENT '独立团利率',
  `rate_increase` DECIMAL(5,2) COMMENT '利率提升幅度',
  `term` VARCHAR(20) COMMENT '存款期限',
  `min_amount` DECIMAL(15,2) COMMENT '起存金额',
  `max_amount` DECIMAL(15,2) COMMENT '最高金额',
  `target_members` INT NOT NULL COMMENT '目标人数',
  `current_members` INT DEFAULT 0 COMMENT '当前人数',
  `min_vip_level` INT DEFAULT 1 COMMENT '最低会员等级',
  `start_time` DATETIME COMMENT '开始时间',
  `end_time` DATETIME COMMENT '结束时间',
  `status` ENUM('recruiting', 'forming', 'active', 'completed', 'cancelled') DEFAULT 'recruiting' COMMENT '状态',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_status` (`status`),
  INDEX `idx_product_type` (`product_type`),
  INDEX `idx_start_time` (`start_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='独立团表';

-- 独立团成员表
CREATE TABLE IF NOT EXISTS `group_members` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `group_id` INT NOT NULL COMMENT '独立团ID',
  `user_id` INT NOT NULL COMMENT '用户ID',
  `amount` DECIMAL(15,2) COMMENT '存款金额',
  `join_time` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '加入时间',
  `status` ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'pending' COMMENT '状态',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_group_user` (`group_id`, `user_id`),
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_status` (`status`),
  FOREIGN KEY (`group_id`) REFERENCES `independent_groups`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='独立团成员表';

-- 特种兵申请表
CREATE TABLE IF NOT EXISTS `special_forces_applications` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `user_id` INT NOT NULL COMMENT '用户ID',
  `product_type` ENUM('current', 'fixed', 'usd') NOT NULL COMMENT '产品类型',
  `amount` DECIMAL(15,2) NOT NULL COMMENT '存款金额',
  `term` VARCHAR(20) COMMENT '期望期限',
  `bank_preference` VARCHAR(100) COMMENT '银行偏好',
  `rate_expectation` DECIMAL(5,2) COMMENT '期望利率',
  `other_requirements` TEXT COMMENT '其他要求',
  `status` ENUM('pending', 'reviewing', 'negotiating', 'approved', 'rejected', 'completed') DEFAULT 'pending' COMMENT '状态',
  `admin_notes` TEXT COMMENT '管理员备注',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_status` (`status`),
  INDEX `idx_created_at` (`created_at`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='特种兵申请表';

-- 特种兵方案表
CREATE TABLE IF NOT EXISTS `special_forces_solutions` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `application_id` INT NOT NULL COMMENT '申请ID',
  `bank_id` INT COMMENT '银行ID',
  `bank_name` VARCHAR(50) COMMENT '银行名称',
  `product_name` VARCHAR(100) COMMENT '产品名称',
  `public_rate` DECIMAL(5,2) COMMENT '公开利率',
  `special_rate` DECIMAL(5,2) COMMENT '特种兵利率',
  `rate_increase` DECIMAL(5,2) COMMENT '利率提升幅度',
  `term` VARCHAR(20) COMMENT '存款期限',
  `min_amount` DECIMAL(15,2) COMMENT '起存金额',
  `max_amount` DECIMAL(15,2) COMMENT '最高金额',
  `special_terms` TEXT COMMENT '特殊条款',
  `status` ENUM('proposed', 'accepted', 'rejected') DEFAULT 'proposed' COMMENT '状态',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_application_id` (`application_id`),
  INDEX `idx_status` (`status`),
  FOREIGN KEY (`application_id`) REFERENCES `special_forces_applications`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='特种兵方案表';

-- 银行对接记录表
CREATE TABLE IF NOT EXISTS `bank_negotiations` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `bank_id` INT NOT NULL COMMENT '银行ID',
  `bank_name` VARCHAR(50) NOT NULL COMMENT '银行名称',
  `contact_person` VARCHAR(50) COMMENT '联系人',
  `contact_phone` VARCHAR(20) COMMENT '联系电话',
  `contact_email` VARCHAR(100) COMMENT '联系邮箱',
  `product_type` ENUM('current', 'fixed', 'usd') NOT NULL COMMENT '产品类型',
  `public_rate` DECIMAL(5,2) COMMENT '公开利率',
  `negotiated_rate` DECIMAL(5,2) COMMENT '议价利率',
  `rate_increase` DECIMAL(5,2) COMMENT '利率提升',
  `min_amount` DECIMAL(15,2) COMMENT '最低金额要求',
  `max_amount` DECIMAL(15,2) COMMENT '最高金额',
  `total_amount` DECIMAL(15,2) COMMENT '总金额',
  `member_count` INT COMMENT '会员数量',
  `status` ENUM('negotiating', 'agreed', 'rejected', 'completed') DEFAULT 'negotiating' COMMENT '状态',
  `notes` TEXT COMMENT '备注',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_bank_id` (`bank_id`),
  INDEX `idx_status` (`status`),
  INDEX `idx_product_type` (`product_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='银行对接记录表';

-- 会员收益记录表
CREATE TABLE IF NOT EXISTS `member_profits` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `user_id` INT NOT NULL COMMENT '用户ID',
  `type` ENUM('group', 'special') NOT NULL COMMENT '类型：独立团/特种兵',
  `reference_id` INT NOT NULL COMMENT '关联ID（独立团ID或特种兵申请ID）',
  `amount` DECIMAL(15,2) NOT NULL COMMENT '存款金额',
  `public_rate` DECIMAL(5,2) COMMENT '公开利率',
  `special_rate` DECIMAL(5,2) COMMENT '专属利率',
  `rate_increase` DECIMAL(5,2) COMMENT '利率提升',
  `extra_profit` DECIMAL(15,2) COMMENT '额外收益',
  `start_date` DATE COMMENT '开始日期',
  `end_date` DATE COMMENT '结束日期',
  `status` ENUM('active', 'completed', 'cancelled') DEFAULT 'active' COMMENT '状态',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_type` (`type`),
  INDEX `idx_status` (`status`),
  INDEX `idx_reference_id` (`reference_id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='会员收益记录表';
