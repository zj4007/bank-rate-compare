require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const currentRoutes = require('./routes/current');
const fixedRoutes = require('./routes/fixed');
const usdRoutes = require('./routes/usd');
const userRoutes = require('./routes/user');

const pointsRoutes = require('./routes/points');
const checkinRoutes = require('./routes/checkin');
const alertsRoutes = require('./routes/alerts');
const recommendationRoutes = require('./routes/recommendation');
const socialRoutes = require('./routes/social');
const forumRoutes = require('./routes/forum');
const gamificationRoutes = require('./routes/gamification');
const ratesRoutes = require('./routes/rates');
const groupsRoutes = require('./routes/groups');
const specialRoutes = require('./routes/special');
const profitSharesRoutes = require('./routes/profit-shares');
const uploadRoutes = require('./routes/upload');
const invitationRoutes = require('./routes/invitation');
const path = require('path');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: '请求过于频繁，请稍后再试'
});

app.use('/api', limiter);

app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/current', currentRoutes);
app.use('/api/fixed', fixedRoutes);
app.use('/api/usd', usdRoutes);
app.use('/api/user', userRoutes);

app.use('/api/points', pointsRoutes);
app.use('/api/checkin', checkinRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/recommendation', recommendationRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/rates', ratesRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/special', specialRoutes);
app.use('/api/profit-shares', profitSharesRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/invitation', invitationRoutes);

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/admin', express.static(path.join(__dirname, 'admin')));

app.get('/api/health', (req, res) => {
  res.json({ code: 0, message: '服务正常' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    code: -1,
    message: '服务器内部错误'
  });
});

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`服务器运行在 http://${HOST}:${PORT}`);
  console.log(`局域网访问地址: http://192.168.2.102:${PORT}`);
  
  const scheduler = require('./scheduler');
  scheduler.start();
});
