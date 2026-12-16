CREATE DATABASE IF NOT EXISTS bank_rate_compare DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE bank_rate_compare;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  openid VARCHAR(100) NOT NULL UNIQUE,
  session_key VARCHAR(100),
  nickname VARCHAR(100),
  avatar VARCHAR(500),
  phone VARCHAR(20),
  is_vip TINYINT DEFAULT 0,
  vip_expire_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_openid (openid),
  INDEX idx_vip (is_vip, vip_expire_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exchange_rates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bank_name VARCHAR(100) NOT NULL,
  currency_pair VARCHAR(20) NOT NULL,
  buy_rate DECIMAL(10, 6),
  sell_rate DECIMAL(10, 6),
  middle_rate DECIMAL(10, 6),
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  source VARCHAR(50),
  INDEX idx_bank_currency (bank_name, currency_pair),
  INDEX idx_update_time (update_time),
  INDEX idx_currency_pair (currency_pair)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS current_rates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bank_name VARCHAR(100) NOT NULL,
  product_name VARCHAR(200),
  rate DECIMAL(8, 6),
  min_amount DECIMAL(15, 2),
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  source VARCHAR(50),
  INDEX idx_bank (bank_name),
  INDEX idx_rate (rate),
  INDEX idx_update_time (update_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fixed_rates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bank_name VARCHAR(100) NOT NULL,
  term VARCHAR(50) NOT NULL,
  rate DECIMAL(8, 6),
  min_amount DECIMAL(15, 2),
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  source VARCHAR(50),
  INDEX idx_bank_term (bank_name, term),
  INDEX idx_term (term),
  INDEX idx_rate (rate),
  INDEX idx_update_time (update_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS favorites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(50) NOT NULL,
  bank_name VARCHAR(100),
  product_id INT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_type (user_id, type),
  INDEX idx_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vip_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  duration INT NOT NULL,
  features JSON,
  is_popular TINYINT DEFAULT 0,
  is_active TINYINT DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vip_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  plan_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES vip_plans(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crawl_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bank_name VARCHAR(100),
  type VARCHAR(50),
  status VARCHAR(20),
  error_message TEXT,
  start_time DATETIME,
  end_time DATETIME,
  data_count INT,
  INDEX idx_bank_type (bank_name, type),
  INDEX idx_status (status),
  INDEX idx_start_time (start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO vip_plans (name, price, duration, features, is_popular, is_active) VALUES
('月度会员', 9.9, 1, '["无广告", "数据实时推送", "专属客服", "历史数据查询"]', 0, 1),
('季度会员', 26.9, 3, '["无广告", "数据实时推送", "专属客服", "历史数据查询", "利率预警"]', 0, 1),
('年度会员', 89.9, 12, '["无广告", "数据实时推送", "专属客服", "历史数据查询", "利率预警", "个性化推荐", "数据导出"]', 1, 1);
