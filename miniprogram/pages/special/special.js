const app = getApp();

Page({
  data: {
    currentTab: 'apply',
    formData: {
      productType: 'fixed',
      amount: '',
      term: '',
      bankPreference: '',
      rateExpectation: '',
      otherRequirements: ''
    },
    termOptions: ['1个月', '3个月', '6个月', '1年', '2年', '3年'],
    applications: [],
    profits: [],
    loading: false
  },

  onLoad() {
    this.loadApplications();
    this.loadProfits();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      currentTab: tab
    });

    if (tab === 'my') {
      this.loadApplications();
    } else if (tab === 'profits') {
      this.loadProfits();
    }
  },

  selectProductType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      'formData.productType': type
    });
  },

  onAmountInput(e) {
    this.setData({
      'formData.amount': e.detail.value
    });
  },

  selectTerm(e) {
    const term = e.currentTarget.dataset.term;
    this.setData({
      'formData.term': term
    });
  },

  onBankPreferenceInput(e) {
    this.setData({
      'formData.bankPreference': e.detail.value
    });
  },

  onRateExpectationInput(e) {
    this.setData({
      'formData.rateExpectation': e.detail.value
    });
  },

  onOtherRequirementsInput(e) {
    this.setData({
      'formData.otherRequirements': e.detail.value
    });
  },

  async submitApplication() {
    // Check VIP level
    const userInfo = app.globalData.userInfo;
    if (!userInfo || !userInfo.vipLevel || userInfo.vipLevel < 9) {
      wx.showToast({
        title: '需要VIP9及以上等级才能申请特种兵服务',
        icon: 'none'
      });
      return;
    }

    const { productType, amount, term, bankPreference, rateExpectation, otherRequirements } = this.data.formData;

    if (!productType) {
      wx.showToast({
        title: '请选择产品类型',
        icon: 'none'
      });
      return;
    }

    if (!amount) {
      wx.showToast({
        title: '请输入存款金额',
        icon: 'none'
      });
      return;
    }

    const amountValue = parseFloat(amount);
    if (amountValue < 100000) {
      wx.showToast({
        title: '特种兵服务建议存款金额10万以上',
        icon: 'none'
      });
      return;
    }

    try {
      const res = await app.request({
        url: '/special/apply',
        method: 'POST',
        data: {
          productType,
          amount,
          term,
          bankPreference,
          rateExpectation,
          otherRequirements
        }
      });

      wx.showToast({
        title: '申请提交成功',
        icon: 'success'
      });

      setTimeout(() => {
        this.setData({
          currentTab: 'my',
          formData: {
            productType: 'fixed',
            amount: '',
            term: '',
            bankPreference: '',
            rateExpectation: '',
            otherRequirements: ''
          }
        });
        this.loadApplications();
      }, 1500);
    } catch (error) {
      console.error('提交特种兵申请失败:', error);
      wx.showToast({
        title: '提交失败，请重试',
        icon: 'none'
      });
    }
  },

  async loadApplications() {
    if (this.data.loading) return;

    this.setData({
      loading: true
    });

    try {
      const res = await app.request({
        url: '/special/list',
        method: 'GET',
        data: {
          page: 1,
          pageSize: 20
        }
      });

      this.setData({
        applications: res.list || []
      });
    } catch (error) {
      console.error('加载特种兵申请列表失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({
        loading: false
      });
    }
  },

  async loadProfits() {
    if (this.data.loading) return;

    this.setData({
      loading: true
    });

    try {
      const res = await app.request({
        url: '/special/my-profits',
        method: 'GET'
      });

      this.setData({
        profits: res || []
      });
    } catch (error) {
      console.error('加载我的收益失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({
        loading: false
      });
    }
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/special-detail/special-detail?id=${id}`
    });
  },

  onShareAppMessage() {
    return {
      title: '特色定存 - 高息定期存款精选',
      path: '/pages/special/special'
    };
  },

  onShareTimeline() {
    return { title: '特色定存 - 高息定期存款精选' };
  }
});
