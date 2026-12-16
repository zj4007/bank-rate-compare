const app = getApp();
const currentIcon = require('../../images/current-icon.js');
const fixedIcon = require('../../images/fixed-icon.js');
const usdIcon = require('../../images/usd-icon.js');
const vipBanner = require('../../images/vip-banner.js');

Page({
  data: {
    currentIcon,
    fixedIcon,
    usdIcon,
    vipBanner,
    isVip: false,
    loading: false
  },

  onLoad() {
    this.checkLogin();
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      });
    }
  },

  onPullDownRefresh() {
    wx.stopPullDownRefresh();
  },

  checkLogin() {
    this.setData({ isVip: app.globalData.isVip });
  },

  navigateTo(e) {
    const url = e.currentTarget.dataset.url;
    const tabPages = ['/pages/index/index', '/pages/vip/vip', '/pages/user/user'];
    
    if (tabPages.includes(url)) {
      wx.switchTab({ url });
    } else {
      wx.navigateTo({ url });
    }
  },

  navigateToUser() {
    wx.navigateTo({ url: '/pages/user/user' });
  },

  navigateToAdmin() {
    wx.navigateTo({ url: '/pages/admin/admin' });
  },

  viewDetail(e) {
    const item = e.currentTarget.dataset.item;
    wx.navigateTo({
      url: `/pages/detail/detail?type=fixed&id=${item.id}`
    });
  },

  formatTime(time) {
    const date = new Date(time);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }
});
