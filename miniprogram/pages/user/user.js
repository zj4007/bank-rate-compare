const app = getApp();

Page({
  data: {
    userInfo: null,
    stats: {
      totalProducts: 0,
      totalAmount: 0,
      pendingInterest: 0,
      upcomingMaturity: 0
    }
  },

  onLoad() {
    this.loadUserInfo();
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1
      });
    }
    this.setData({ userInfo: app.globalData.userInfo });
    this.loadFinanceStats();
  },

  async loadUserInfo() {
    if (!app.globalData.token) {
      await app.silentLogin();
    }
    
    if (app.globalData.userInfo) {
      this.setData({ userInfo: app.globalData.userInfo });
    }
  },

  loadFinanceStats() {
    const products = wx.getStorageSync(app.getProductsKey()) || [];
    
    const totalProducts = products.length;
    const totalAmount = products.reduce((sum, product) => {
      const amount = parseFloat(product.amount) || 0;
      return sum + amount;
    }, 0);
    
    const pendingInterest = products.reduce((sum, product) => {
      const rate = parseFloat(product.rate) || 0;
      const amount = parseFloat(product.amount) || 0;
      const days = this.calculateDaysUntilMaturity(product.maturityDate);
      const interest = (amount * rate / 100) * (days / 365);
      return sum + interest;
    }, 0);
    
    const upcomingMaturity = products.filter(product => {
      const days = this.calculateDaysUntilMaturity(product.maturityDate);
      return days <= 30;
    }).length;
    
    this.setData({
      stats: {
        totalProducts,
        totalAmount: totalAmount.toFixed(2),
        pendingInterest: pendingInterest.toFixed(2),
        upcomingMaturity
      }
    });
  },

  calculateDaysUntilMaturity(maturityDate) {
    const now = new Date();
    const maturity = new Date(maturityDate);
    const diffTime = maturity - now;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  },

  async handleLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  },

  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('token');
          wx.removeStorageSync('userInfo');
          app.globalData.token = null;
          app.globalData.userInfo = null;
          this.setData({ userInfo: null });
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          });
        }
      }
    });
  },

  handleUpdateProfile() {
    wx.navigateTo({
      url: './profile-edit'
    });
  },

  handleAbout() {
    wx.showModal({
      title: '关于存利比',
      content: '您好！欢迎使用存利比银行利率对比小程序。\n\n我们是一家专注于银行金融产品数据服务的平台，致力于为您提供最全面、最实时的利率信息。\n\n【核心服务】\n• 全国银行利率实时对比\n• 活期理财产品收益分析\n• 定期存款与大额存单查询\n• 个性化财务规划工具\n\n【特别说明】\n本平台仅展示全国部分主流银行的公示存款利率。由于各家银行在不同地域、针对不同客户群体、不同存款金额时，实际执行的存款利率可能会有所差异，因此无法全面覆盖所有情况。\n\n【专属服务】\n如您希望了解更多更高利率的银行存款产品，可添加我们的专属服务微信：llmbank，我们将为您提供更优质、更高效、更全面的个性化服务。\n\n【我们的理念】\n让每一位用户都能轻松找到最适合自己的金融产品，\n让您的每一分钱都能发挥最大价值。\n\n【服务承诺】\n我们将持续优化产品体验，\n为您提供更专业、更便捷的金融数据服务。\n\n感谢您的支持与信任！',
      showCancel: false
    });
  },

  handleFeedback() {
    wx.navigateTo({
      url: './feedback'
    });
  },

  navigateTo(e) {
    const url = e.currentTarget.dataset.url;
    console.log('Navigating to:', url);
    
    // Check if the URL is a tab page
    const tabPages = ['/pages/index/index', '/pages/user/user'];
    
    if (tabPages.includes(url)) {
      wx.switchTab({
        url: url,
        success: function(res) {
          console.log('Switch tab success:', res);
        },
        fail: function(err) {
          console.error('Switch tab failed:', err);
          wx.showToast({
            title: '导航失败',
            icon: 'none'
          });
        }
      });
    } else {
      wx.navigateTo({
        url: url,
        success: function(res) {
          console.log('NavigateTo success:', res);
        },
        fail: function(err) {
          console.error('NavigateTo failed:', err);
          wx.showToast({
            title: '导航失败',
            icon: 'none'
          });
        }
      });
    }
  },

  // 连续点头像 6 次进入管理后台（隐藏入口）
  _avatarTaps: 0,
  _avatarTapTimer: null,

  onAvatarTap() {
    this._avatarTaps = (this._avatarTaps || 0) + 1;
    if (this._avatarTapTimer) clearTimeout(this._avatarTapTimer);
    this._avatarTapTimer = setTimeout(() => { this._avatarTaps = 0; }, 2000);

    if (this._avatarTaps >= 6) {
      this._avatarTaps = 0;
      wx.navigateTo({ url: '/pages/admin/admin' });
    }
  },


});
