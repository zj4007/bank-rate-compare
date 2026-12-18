Component({
  data: {
    selected: 0,
    color: "#999",
    selectedColor: "#667eea",
    list: [
      {
        pagePath: "/pages/index/index",
        iconPath: "/images/home-icon.svg",
        selectedIconPath: "/images/home-icon-active.svg",
        text: "首页",
        icon: "🏠"
      },
  

      {
        pagePath: "/pages/user/user",
        iconPath: "/images/user-icon.svg",
        selectedIconPath: "/images/user-icon-active.svg",
        text: "我的",
        icon: "👤"
      }
    ]
  },
  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset;
      const url = data.path;

      // 已经在该页面，或 500ms 内重复点击 → 忽略，避免路由竞态
      const pages = getCurrentPages();
      const current = pages.length ? `/${pages[pages.length - 1].route}` : '';
      if (current === url) return;
      const now = Date.now();
      if (this._lastTapAt && now - this._lastTapAt < 500) return;
      this._lastTapAt = now;

      // 点"我的"需要登录
      if (url === '/pages/user/user') {
        const token = wx.getStorageSync('token');
        if (!token) {
          wx.navigateTo({
            url: `/pages/login/login?redirect=${encodeURIComponent(url)}`
          });
          return;
        }
      }
      wx.switchTab({ url });
    }
  }
});