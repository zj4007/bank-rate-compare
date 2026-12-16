# 银行利率对比小程序 - 部署文档

## 项目简介

银行利率对比小程序为客户提供全国各家银行的汇率对比、活期理财利率对比、定期存款各期限利率对比、大额存单各期限利率对比等服务。所有数据每日自动更新，从各家银行官网、银行APP、银行小程序等途径获取，保证及时、准确、全面。

## 技术栈

### 后端
- Node.js + Express
- MySQL 数据库
- Redis 缓存
- Puppeteer 网页爬虫
- node-cron 定时任务
- JWT 身份认证

### 前端
- 微信小程序原生框架
- WXML / WXSS / JavaScript

## 项目结构

```
小程序/
├── backend/                 # 后端服务
│   ├── crawler/            # 爬虫模块
│   │   ├── BaseCrawler.js  # 基础爬虫类
│   │   ├── ICBCExchangeCrawler.js  # 工商银行汇率爬虫
│   │   ├── ICBCFixedCrawler.js     # 工商银行定期存款爬虫
│   │   ├── CCBExchangeCrawler.js   # 建设银行汇率爬虫
│   │   ├── ABCFixedCrawler.js      # 农业银行定期存款爬虫
│   │   ├── BOCExchangeCrawler.js   # 中国银行汇率爬虫
│   │   ├── BOCFixedCrawler.js      # 中国银行定期存款爬虫
│   │   ├── BOCOMExchangeCrawler.js # 交通银行汇率爬虫
│   │   ├── CMBExchangeCrawler.js   # 招商银行汇率爬虫
│   │   ├── CMBFixedCrawler.js      # 招商银行定期存款爬虫
│   │   ├── CMBCertificateCrawler.js # 招商银行大额存单爬虫
│   │   ├── SPDBExchangeCrawler.js  # 浦发银行汇率爬虫
│   │   ├── CIBExchangeCrawler.js   # 兴业银行汇率爬虫
│   │   └── index.js        # 爬虫入口
│   ├── database/           # 数据库
│   │   └── init.sql        # 数据库初始化脚本
│   ├── middleware/         # 中间件
│   │   └── auth.js         # 认证中间件
│   ├── routes/             # 路由
│   │   ├── auth.js         # 认证路由
│   │   ├── exchange.js     # 汇率路由
│   │   ├── current.js      # 活期理财路由
│   │   ├── fixed.js        # 定期存款路由
│   │   ├── certificate.js  # 大额存单路由
│   │   ├── user.js         # 用户路由
│   │   └── vip.js          # VIP路由
│   ├── scheduler/          # 定时任务
│   │   └── index.js        # 定时任务入口
│   ├── utils/              # 工具类
│   │   ├── db.js           # 数据库连接
│   │   ├── jwt.js          # JWT工具
│   │   ├── logger.js       # 日志工具
│   │   └── redis.js        # Redis连接
│   ├── server.js           # 服务器入口
│   ├── package.json        # 依赖配置
│   └── .env.example        # 环境变量示例
└── miniprogram/            # 小程序前端
    ├── pages/              # 页面
    │   ├── index/          # 首页
    │   ├── exchange/       # 汇率对比页
    │   ├── current/        # 活期理财页
    │   ├── fixed/          # 定期存款页
    │   ├── certificate/    # 大额存单页
    │   ├── detail/         # 详情页
    │   ├── user/           # 用户中心
    │   └── vip/            # VIP会员页
    ├── images/             # 图片资源
    ├── app.js              # 小程序入口
    ├── app.json            # 小程序配置
    └── app.wxss            # 全局样式
```

## 部署步骤

### 1. 环境准备

#### 1.1 安装 Node.js
确保服务器已安装 Node.js (建议版本 16.x 或更高)

```bash
node -v
npm -v
```

#### 1.2 安装 MySQL
确保服务器已安装 MySQL (建议版本 8.0 或更高)

```bash
mysql --version
```

#### 1.3 安装 Redis
确保服务器已安装 Redis

```bash
redis-cli --version
```

### 2. 后端部署

#### 2.1 上传代码
将 `backend` 目录上传到服务器

#### 2.2 安装依赖
```bash
cd backend
npm install
```

#### 2.3 配置环境变量
复制 `.env.example` 为 `.env` 并配置以下变量：

```env
# 服务器配置
PORT=3000

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=bank_rate_compare

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# 微信小程序配置
WX_APP_ID=your_appid
WX_APP_SECRET=your_app_secret

# JWT配置
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d

# API域名配置
API_BASE_URL=https://your-domain.com/api
```

#### 2.4 初始化数据库
```bash
mysql -u root -p < database/init.sql
```

#### 2.5 启动服务
开发环境：
```bash
npm run dev
```

生产环境：
```bash
npm start
```

#### 2.6 启动定时任务
```bash
npm run scheduler
```

建议使用 PM2 进行进程管理：

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start server.js --name bank-api

# 启动定时任务
pm2 start scheduler/index.js --name bank-scheduler

# 查看状态
pm2 status

# 查看日志
pm2 logs

# 设置开机自启
pm2 startup
pm2 save
```

### 3. 前端部署

#### 3.1 配置小程序
1. 登录微信公众平台
2. 创建小程序
3. 获取 AppID 和 AppSecret
4. 配置服务器域名（将后端 API 域名添加到 request 合法域名）

#### 3.2 修改配置
修改 `miniprogram/app.js` 中的 `baseUrl`：

```javascript
globalData: {
  userInfo: null,
  token: null,
  isVip: false,
  baseUrl: 'https://your-api-domain.com/api'
}
```

#### 3.3 上传代码
使用微信开发者工具打开 `miniprogram` 目录
1. 点击"上传"按钮
2. 填写版本号和项目备注
3. 提交审核

### 4. Nginx 配置

#### 4.1 安装 Nginx
```bash
sudo apt-get install nginx
```

#### 4.2 配置反向代理
创建配置文件 `/etc/nginx/sites-available/bank-rate-compare`：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### 4.3 启用配置
```bash
sudo ln -s /etc/nginx/sites-available/bank-rate-compare /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 4.4 配置 HTTPS（推荐）
使用 Let's Encrypt 免费证书：

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### 5. 监控和维护

#### 5.1 日志监控
```bash
# 查看应用日志
pm2 logs bank-api

# 查看定时任务日志
pm2 logs bank-scheduler
```

#### 5.2 数据备份
定期备份数据库：

```bash
# 创建备份脚本
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mysqldump -u root -p bank_rate_compare > /backup/bank_rate_$DATE.sql

# 设置定时任务
crontab -e
# 每天凌晨2点备份
0 2 * * * /path/to/backup-script.sh
```

#### 5.3 性能优化
- 使用 Redis 缓存热点数据
- 定期清理过期数据
- 监控服务器资源使用情况
- 根据需要调整爬虫运行频率

## API 文档

### 认证接口

#### 登录
```
POST /api/auth/login
Body: { code: "微信登录code" }
Response: { code: 0, data: { token, userInfo } }
```

#### 检查认证状态
```
GET /api/auth/check-auth
Headers: { Authorization: "Bearer token" }
Response: { code: 0, data: userInfo }
```

#### 更新用户信息
```
POST /api/auth/update-profile
Headers: { Authorization: "Bearer token" }
Body: { nickname, avatar, phone }
Response: { code: 0, message: "更新成功" }
```

### 汇率接口

#### 获取汇率列表
```
GET /api/exchange/list
Response: { code: 0, data: [...] }
```

#### 汇率对比
```
GET /api/exchange/compare?currencyPair=USD/CNY
Response: { code: 0, data: [...] }
```

#### 汇率趋势
```
GET /api/exchange/trend?bankName=工商银行&currencyPair=USD/CNY&days=7
Response: { code: 0, data: [...] }
```

#### 最优汇率
```
GET /api/exchange/best-rates
Response: { code: 0, data: [...] }
```

#### 货币对列表
```
GET /api/exchange/currency-pairs
Response: { code: 0, data: [...] }
```

### 活期理财接口

#### 获取活期理财列表
```
GET /api/current/list
Response: { code: 0, data: [...] }
```

#### 活期理财对比
```
GET /api/current/compare
Response: { code: 0, data: [...] }
```

### 定期存款接口

#### 获取定期存款列表
```
GET /api/fixed/list
Response: { code: 0, data: [...] }
```

#### 定期存款对比
```
GET /api/fixed/compare?term=1年
Response: { code: 0, data: [...] }
```

#### 期限列表
```
GET /api/fixed/terms
Response: { code: 0, data: [...] }
```

### 大额存单接口

#### 获取大额存单列表
```
GET /api/certificate/list
Response: { code: 0, data: [...] }
```

#### 大额存单对比
```
GET /api/certificate/compare?term=1年&minAmount=100000
Response: { code: 0, data: [...] }
```

#### 期限列表
```
GET /api/certificate/terms
Response: { code: 0, data: [...] }
```

### 用户接口

#### 获取用户信息
```
GET /api/user/profile
Headers: { Authorization: "Bearer token" }
Response: { code: 0, data: userInfo }
```

#### 收藏/取消收藏
```
POST /api/user/favorite
Headers: { Authorization: "Bearer token" }
Body: { type, bankName, productId }
Response: { code: 0, data: { isFavorite } }
```

#### 获取收藏列表
```
GET /api/user/favorites?type=exchange
Headers: { Authorization: "Bearer token" }
Response: { code: 0, data: [...] }
```

### VIP接口

#### 获取会员套餐
```
GET /api/vip/plans
Response: { code: 0, data: [...] }
```

#### 订阅会员
```
POST /api/vip/subscribe
Headers: { Authorization: "Bearer token" }
Body: { planId }
Response: { code: 0, data: { vipExpireAt } }
```

#### 获取会员状态
```
GET /api/vip/status
Headers: { Authorization: "Bearer token" }
Response: { code: 0, data: { isVip, vipExpireAt } }
```

#### VIP专属功能
```
GET /api/vip/premium-features
Headers: { Authorization: "Bearer token" }
Response: { code: 0, data: { features: [...] } }
```

## 常见问题

### 1. 爬虫无法获取数据
- 检查目标网站是否正常访问
- 检查网络连接
- 检查爬虫代码是否需要更新

### 2. 数据库连接失败
- 检查数据库配置是否正确
- 检查数据库服务是否运行
- 检查防火墙设置

### 3. Redis连接失败
- 检查Redis服务是否运行
- 检查Redis配置是否正确

### 4. 微信登录失败
- 检查AppID和AppSecret是否正确
- 检查小程序是否已发布
- 检查网络连接

## 安全建议

1. 定期更新依赖包
2. 使用强密码
3. 启用HTTPS
4. 定期备份数据
5. 限制API访问频率
6. 监控异常访问

## 联系方式

如有问题，请联系技术支持。