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
      wx.switchTab({
        url
      });
    }
  }
});