const app = getApp();

Page({
  data: {
    currentTab: 'all',
    recommendations: [],
    loading: false
  },

  onLoad() {
    this.loadRecommendations();
  },

  onShow() {
    if (!this.data.loading) {
      this.loadRecommendations();
    }
  },

  async loadRecommendations() {
    this.setData({
      loading: true
    });

    try {
      const type = this.data.currentTab === 'all' ? null : this.data.currentTab;
      const res = await app.request({
        url: '/recommendations/list',
        method: 'GET',
        data: { type }
      });

      const recommendations = res.recommendations.map(item => ({
        ...item,
        bankLogo: this.getBankLogo(item.bankName),
        terms: this.parseTerms(item.terms, item.rates)
      }));

      this.setData({
        recommendations
      });
    } catch (error) {
      console.error('加载推荐失败:', error);
    } finally {
      this.setData({
        loading: false
      });
    }
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === this.data.currentTab) return;

    this.setData({
      currentTab: tab
    });

    this.loadRecommendations();
  },

  async refreshRecommendations() {
    wx.showLoading({
      title: '刷新中...'
    });

    try {
      const res = await app.request({
        url: '/recommendations/refresh',
        method: 'POST'
      });

      wx.showToast({
        title: '刷新成功',
        icon: 'success'
      });

      this.loadRecommendations();
    } catch (error) {
      console.error('刷新推荐失败:', error);
      wx.showToast({
        title: '刷新失败，请重试',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  goToDetail(e) {
    const { id, type } = e.currentTarget.dataset;
    const urlMap = {
      'current': '/pages/detail/detail?id=' + id + '&type=current',
      'fixed': '/pages/detail/detail?id=' + id + '&type=fixed',
      'usd': '/pages/detail/detail?id=' + id + '&type=usd'
    };

    const url = urlMap[type];
    if (url) {
      wx.navigateTo({
        url
      });
    }
  },

  getBankLogo(bankName) {
    const logoMap = {
      '工商银行': '/assets/banks/icbc.png',
      '农业银行': '/assets/banks/abc.png',
      '中国银行': '/assets/banks/boc.png',
      '建设银行': '/assets/banks/ccb.png',
      '交通银行': '/assets/banks/bocom.png',
      '招商银行': '/assets/banks/cmb.png',
      '浦发银行': '/assets/banks/spdb.png',
      '中信银行': '/assets/banks/citic.png',
      '光大银行': '/assets/banks/ceb.png',
      '民生银行': '/assets/banks/cmbc.png',
      '华夏银行': '/assets/banks/hxb.png',
      '平安银行': '/assets/banks/pab.png',
      '广发银行': '/assets/banks/gdb.png',
      '兴业银行': '/assets/banks/cib.png',
      '邮储银行': '/assets/banks/psbc.png'
    };

    return logoMap[bankName] || '/assets/banks/default.png';
  },

  parseTerms(termsStr, ratesStr) {
    try {
      const terms = termsStr ? JSON.parse(termsStr) : [];
      const rates = ratesStr ? JSON.parse(ratesStr) : [];

      return terms.map((term, index) => ({
        term: term,
        rate: rates[index] || '0'
      }));
    } catch (error) {
      console.error('解析期限数据失败:', error);
      return [];
    }
  },

  onReachBottom() {
    if (this.data.recommendations.length > 0) {
      this.loadMoreRecommendations();
    }
  },

  async loadMoreRecommendations() {
    if (this.data.loading) return;

    const page = Math.floor(this.data.recommendations.length / 10) + 1;
    const type = this.data.currentTab === 'all' ? null : this.data.currentTab;

    try {
      const res = await app.request({
        url: '/recommendations/list',
        method: 'GET',
        data: { type, page }
      });

      const newRecommendations = res.recommendations.map(item => ({
        ...item,
        bankLogo: this.getBankLogo(item.bankName),
        terms: this.parseTerms(item.terms, item.rates)
      }));

      this.setData({
        recommendations: [...this.data.recommendations, ...newRecommendations]
      });
    } catch (error) {
      console.error('加载更多推荐失败:', error);
    }
  }
});
