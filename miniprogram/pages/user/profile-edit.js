const app = getApp();

Page({
  data: {
    avatarUrl: '',
    nickname: '',
    canSave: false,
    loading: false,
    redirect: ''
  },

  onLoad(options) {
    if (options.redirect) {
      this.setData({ redirect: decodeURIComponent(options.redirect) });
    }
    const userInfo = app.globalData.userInfo || {};
    this.setData({
      avatarUrl: userInfo.avatar || '',
      nickname: (userInfo.nickname && userInfo.nickname !== '微信用户') ? userInfo.nickname : ''
    }, this.updateCanSave);
  },

  updateCanSave() {
    const { avatarUrl, nickname } = this.data;
    this.setData({ canSave: !!(avatarUrl && nickname) });
  },

  onChooseAvatar(e) {
    const tempUrl = e.detail.avatarUrl;
    if (!tempUrl) return;
    this.setData({ avatarUrl: tempUrl }, this.updateCanSave);
  },

  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value.trim() }, this.updateCanSave);
  },

  onNicknameBlur(e) {
    // 微信 type=nickname 在失焦时才会自动填入，这里确保同步
    const val = (e.detail.value || '').trim();
    if (val) this.setData({ nickname: val }, this.updateCanSave);
  },

  async onSave() {
    if (!this.data.canSave || this.data.loading) return;
    this.setData({ loading: true, canSave: false });

    try {
      // 头像如果是本地临时路径（chooseAvatar 刚选的），先保存到持久路径
      let avatarUrl = this.data.avatarUrl;
      if (avatarUrl && avatarUrl.startsWith('http://tmp') || avatarUrl && avatarUrl.startsWith('wxfile://tmp')) {
        const fs = wx.getFileSystemManager();
        const savedPath = `${wx.env.USER_DATA_PATH}/avatar_${Date.now()}.png`;
        try { fs.saveFileSync(avatarUrl, savedPath); avatarUrl = savedPath; } catch (e) { /* 用原路径 */ }
      }

      // 在线/离线均可保存资料
      await app.request({
        url: '/auth/update-profile',
        method: 'POST',
        silent: true,
        data: { nickname: this.data.nickname, avatar: avatarUrl }
      });

      // 更新本地 storage + globalData
      const newUserInfo = {
        ...app.globalData.userInfo,
        nickname: this.data.nickname,
        avatar: avatarUrl
      };
      app.globalData.userInfo = newUserInfo;
      wx.setStorageSync('userInfo', newUserInfo);

      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => {
        if (this.data.redirect) {
          const url = this.data.redirect;
          if (url.indexOf('/pages/user/user') === 0) wx.switchTab({ url });
          else wx.redirectTo({ url });
        } else {
          wx.reLaunch({ url: '/pages/index/index' });
        }
      }, 700);
    } catch (err) {
      console.error('保存资料失败:', err);
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    } finally {
      this.setData({ loading: false, canSave: this.data.avatarUrl && this.data.nickname });
    }
  }
});
