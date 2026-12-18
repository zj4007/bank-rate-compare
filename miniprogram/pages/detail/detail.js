const app = getApp();

Page({
  data: {
    type: '',
    id: null,
    detail: {},
    isFavorite: false,
    isVip: false,
    rateLabel: ''
  },

  onLoad(options) {
    const { type, id } = options;
    this.setData({ 
      type, 
      id: parseInt(id),
      isVip: app.globalData.isVip
    });

    this.loadDetail();
    this.checkFavorite();
  },

  async loadDetail() {
    try {
      let url;
      switch (this.data.type) {
        case 'exchange':
          url = `/exchange/detail/${this.data.id}`;
          break;
        case 'current':
          url = `/current/detail/${this.data.id}`;
          break;
        case 'fixed':
          url = `/fixed/detail/${this.data.id}`;
          break;
        case 'certificate':
          url = `/certificate/detail/${this.data.id}`;
          break;
        case 'usd':
          url = `/usd/detail/${this.data.id}`;
          break;
        default:
          return;
      }

      let item = null;
      try {
        item = await app.request({ url, silent: true, timeout: 6000 });
      } catch (error) {
        console.warn('详情实时数据不可用，改用本地数据:', error);
        try {
          item = await app.getMockData(url);
        } catch (e) {
          item = null;
        }
      }

      if (item) {
        const rateLabels = {
          'exchange': '中间价',
          'current': '七日年化',
          'fixed': '年利率',
          'certificate': '年利率',
          'usd': '年利率'
        };

        this.setData({
          detail: {
            id: item.id,
            bankName: item.bank_name,
            productName: item.product_name,
            rate: item.rate || item.middle_rate,
            term: item.term,
            minAmount: item.min_amount,
            maxAmount: item.max_amount,
            source: item.source,
            updateTime: this.formatTime(item.update_time)
          },
          rateLabel: rateLabels[this.data.type]
        });
      }
    } catch (error) {
      console.error('加载详情失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  async checkFavorite() {
    if (!app.globalData.token) {
      return;
    }

    try {
      const favorites = await app.request({
        url: '/user/favorites',
        silent: true,
        data: {
          userId: app.globalData.userInfo.id,
          type: this.data.type
        }
      });

      const isFavorite = favorites.some(f => f.product_id === this.data.id);
      this.setData({ isFavorite });
    } catch (error) {
      console.error('检查收藏状态失败:', error);
    }
  },

  async handleFavorite() {
    if (!app.globalData.token) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        showCancel: false,
        success: () => {
          app.login().catch(() => {
            wx.showToast({
              title: '登录失败',
              icon: 'none'
            });
          });
        }
      });
      return;
    }

    try {
      await app.request({
        url: '/user/favorite',
        method: 'POST',
        data: {
          userId: app.globalData.userInfo.id,
          type: this.data.type,
          bankName: this.data.detail.bankName,
          productId: this.data.id
        }
      });

      this.setData({ isFavorite: !this.data.isFavorite });
      wx.showToast({
        title: this.data.isFavorite ? '已取消收藏' : '收藏成功',
        icon: 'success'
      });
    } catch (error) {
      console.error('收藏操作失败:', error);
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      });
    }
  },

  goVip() {
    wx.navigateTo({ url: '/pages/vip/vip' });
  },

  formatTime(time) {
    const date = new Date(time);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },

  onShareAppMessage() {
    return {
      title: `${this.data.detail.bankName} ${this.data.detail.rate}%`,
      path: `/pages/detail/detail?type=${this.data.type}&id=${this.data.id}`
    };
  }
});
