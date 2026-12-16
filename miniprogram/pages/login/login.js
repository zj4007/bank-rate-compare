const app = getApp();
const userIcon = require('../../images/user-icon.js');

Page({
  data: {
    userIcon,
    userInfo: null,
    isFirstLogin: false
  },

  onLoad() {
    this.setData({ 
      userInfo: app.globalData.userInfo,
      isFirstLogin: app.globalData.isFirstLogin
    });
  },

  getPhoneNumber(e) {
    if (e.detail.errMsg === 'getPhoneNumber:ok') {
      wx.showLoading({ title: '登录中...' });
      
      app.getPhoneNumber(e).then(() => {
        return app.silentLogin();
      }).then(() => {
        wx.hideLoading();
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      }).catch((error) => {
        wx.hideLoading();
        wx.showToast({
          title: '登录失败',
          icon: 'none'
        });
      });
    } else {
      wx.showToast({
        title: '获取手机号失败',
        icon: 'none'
      });
    }
  },

  skipLogin() {
    wx.navigateBack();
  }
});
