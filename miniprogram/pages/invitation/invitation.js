const app = getApp();

Page({
  data: {
    inviteCode: '',
    inputCode: '',
    submitting: false,
    stats: {
      totalInvites: 0,
      completedInvites: 0,
      totalPoints: 0
    },
    records: []
  },

  onLoad(options) {
    if (options.code) {
      this.setData({ inputCode: options.code });
    }
    this.loadInviteCode();
    this.loadStats();
    this.loadRecords();
  },

  async loadInviteCode() {
    try {
      const res = await app.request({
        url: '/invitation/my-code',
        method: 'GET'
      });

      if (res.success) {
        this.setData({ inviteCode: res.data.inviteCode });
      }
    } catch (error) {
      console.error('加载邀请码失败:', error);
    }
  },

  async loadStats() {
    try {
      const res = await app.request({
        url: '/invitation/records',
        method: 'GET'
      });

      if (res.success) {
        this.setData({
          'stats.totalInvites': res.data.totalInvites,
          'stats.completedInvites': res.data.completedInvites
        });

        this.loadTotalPoints();
      }
    } catch (error) {
      console.error('加载统计数据失败:', error);
    }
  },

  async loadTotalPoints() {
    try {
      const res = await app.request({
        url: '/invitation/rewards',
        method: 'GET'
      });

      if (res.success) {
        this.setData({
          'stats.totalPoints': res.data.totalPoints
        });
      }
    } catch (error) {
      console.error('加载积分统计失败:', error);
    }
  },

  async loadRecords() {
    try {
      const res = await app.request({
        url: '/invitation/records',
        method: 'GET'
      });

      if (res.success) {
        const formattedRecords = res.data.invitations.map(item => ({
          ...item,
          createdAt: this.formatDate(item.createdAt)
        }));

        this.setData({ records: formattedRecords });
      }
    } catch (error) {
      console.error('加载邀请记录失败:', error);
    }
  },

  onCodeInput(e) {
    this.setData({
      inputCode: e.detail.value.toUpperCase()
    });
  },

  async copyInviteCode() {
    try {
      await wx.setClipboardData({
        data: this.data.inviteCode
      });

      wx.showToast({
        title: '邀请码已复制',
        icon: 'success'
      });
    } catch (error) {
      wx.showToast({
        title: '复制失败',
        icon: 'none'
      });
    }
  },

  async useInviteCode() {
    const { inputCode } = this.data;

    if (!inputCode) {
      wx.showToast({
        title: '请输入邀请码',
        icon: 'none'
      });
      return;
    }

    if (inputCode.length !== 8) {
      wx.showToast({
        title: '邀请码格式错误',
        icon: 'none'
      });
      return;
    }

    this.setData({ submitting: true });

    try {
      const res = await app.request({
        url: '/invitation/use',
        method: 'POST',
        data: { inviteCode: inputCode }
      });

      if (res.success) {
        wx.showToast({
          title: res.message,
          icon: 'success',
          duration: 2000
        });

        this.setData({ inputCode: '' });

        setTimeout(() => {
          this.loadStats();
          this.loadRecords();
        }, 1000);
      } else {
        wx.showToast({
          title: res.message || '使用失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('使用邀请码失败:', error);
      wx.showToast({
        title: '使用失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({ submitting: false });
    }
  },

  goBack() {
    wx.navigateBack({
      delta: 1
    });
  },

  onShareAppMessage() {
    return {
      title: '我发现了一个超好用的银行利率对比小程序',
      path: `/pages/invitation/invitation?code=${this.data.inviteCode}`,
      imageUrl: '/images/share-invite.png'
    };
  },

  onShareTimeline() {
    return {
      title: '邀请好友使用银行利率对比小程序，双方都得积分',
      query: `code=${this.data.inviteCode}`,
      imageUrl: '/images/share-invite.png'
    };
  },

  formatDate(dateString) {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  }
});
