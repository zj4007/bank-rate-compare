const app = getApp();
const userIcon = require('../../images/user-icon.js');

Page({
  data: {
    userIcon,
    agreed: false,
    loading: false,
    canSubmit: false,
    avatarUrl: '',
    nickname: '',
    nicknameFocus: false,
    redirect: ''
  },

  onLoad(options) {
    if (options.redirect) {
      this.setData({ redirect: decodeURIComponent(options.redirect) });
    }
  },

  // 选头像 → 存到本地持久路径
  onChooseAvatar(e) {
    const tempPath = e.detail.avatarUrl;
    if (!tempPath) return;

    try {
      const fs = wx.getFileSystemManager();
      const savedPath = `${wx.env.USER_DATA_PATH}/avatar_${Date.now()}.jpg`;
      fs.saveFileSync(tempPath, savedPath);
      this.setData({ avatarUrl: savedPath, nicknameFocus: true }, this.updateCanSubmit);
    } catch (err) {
      wx.showToast({ title: '头像保存失败', icon: 'none' });
    }
  },

  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value.trim(), nicknameFocus: false }, this.updateCanSubmit);
  },

  onNicknameBlur(e) {
    const val = (e.detail.value || '').trim();
    this.setData({ nicknameFocus: false });
    if (val) this.setData({ nickname: val }, this.updateCanSubmit);
  },

  onAgreeChange(e) {
    const agreed = e.detail.value.indexOf('agree') >= 0;
    this.setData({ agreed }, this.updateCanSubmit);
  },

  updateCanSubmit() {
    this.setData({
      canSubmit: !!(this.data.avatarUrl && this.data.nickname && this.data.agreed && !this.data.loading)
    });
  },

  async onLoginTap() {
    if (!this.data.canSubmit || this.data.loading || this._redirecting) return;
    this.setData({ loading: true, canSubmit: false });

    try {
      const res = await app.login({
        nickname: this.data.nickname,
        avatar: this.data.avatarUrl
      });

      wx.setStorageSync('token', app.globalData.token);
      wx.setStorageSync('userInfo', res);
      this._redirecting = true;

      wx.showToast({ title: '登录成功', icon: 'success' });
      setTimeout(() => {
        const url = this.data.redirect || '/pages/index/index';
        if (url.indexOf('/pages/user/user') === 0 || url.indexOf('/pages/index/index') === 0) {
          wx.switchTab({ url });
        } else {
          wx.redirectTo({ url });
        }
      }, 700);
    } catch (err) {
      wx.showToast({ title: err.message || '登录失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
      this.updateCanSubmit();
    }
  }
});
