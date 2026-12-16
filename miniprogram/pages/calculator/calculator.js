const app = getApp();

Page({
  data: {
    amount: '',
    rate: '',
    termIndex: 0,
    termOptions: [
      { label: '1个月', value: 1, unit: 'month' },
      { label: '3个月', value: 3, unit: 'month' },
      { label: '6个月', value: 6, unit: 'month' },
      { label: '1年', value: 1, unit: 'year' },
      { label: '2年', value: 2, unit: 'year' },
      { label: '3年', value: 3, unit: 'year' },
      { label: '5年', value: 5, unit: 'year' }
    ],
    interestType: 'simple',
    result: null,
    history: []
  },

  onLoad() {
    this.loadHistory();
  },

  onAmountInput(e) {
    this.setData({
      amount: e.detail.value
    });
  },

  onRateInput(e) {
    this.setData({
      rate: e.detail.value
    });
  },

  onTermChange(e) {
    this.setData({
      termIndex: parseInt(e.detail.value)
    });
  },

  selectInterestType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      interestType: type
    });
  },

  quickSelectAmount(e) {
    const amount = e.currentTarget.dataset.amount;
    this.setData({
      amount: amount.toString()
    });
  },

  quickSelectRate(e) {
    const rate = e.currentTarget.dataset.rate;
    this.setData({
      rate: rate.toString()
    });
  },

  calculate() {
    const amount = parseFloat(this.data.amount);
    const rate = parseFloat(this.data.rate);
    const term = this.data.termOptions[this.data.termIndex];
    const interestType = this.data.interestType;

    if (!amount || amount <= 0) {
      wx.showToast({
        title: '请输入有效的存款金额',
        icon: 'none'
      });
      return;
    }

    if (!rate || rate <= 0) {
      wx.showToast({
        title: '请输入有效的年利率',
        icon: 'none'
      });
      return;
    }

    let interest = 0;
    let total = 0;
    let dailyInterest = 0;
    let days = 0;

    if (term.unit === 'month') {
      days = term.value * 30;
    } else {
      days = term.value * 365;
    }

    if (interestType === 'simple') {
      interest = amount * (rate / 100) * (days / 365);
    } else {
      const monthlyRate = rate / 100 / 12;
      let months = 0;

      if (term.unit === 'month') {
        months = term.value;
      } else {
        months = term.value * 12;
      }

      interest = amount * Math.pow(1 + monthlyRate, months) - amount;
    }

    total = amount + interest;
    dailyInterest = interest / days;

    const principalPercent = Math.round((amount / total) * 100);
    const interestPercent = 100 - principalPercent;

    const compareCurrent = amount * (0.3 / 100) * (days / 365);
    const compareFixed = amount * (1.5 / 100) * (days / 365);

    const result = {
      principal: amount.toFixed(2),
      interest: interest.toFixed(2),
      total: total.toFixed(2),
      term: term.label,
      rate: rate.toFixed(2),
      interestType: interestType === 'simple' ? '单利' : '复利',
      dailyInterest: dailyInterest.toFixed(2),
      principalPercent,
      interestPercent,
      compareCurrent: compareCurrent.toFixed(2),
      compareFixed: compareFixed.toFixed(2)
    };

    this.setData({
      result
    });

    this.saveHistory({
      amount: amount.toFixed(2),
      rate: rate.toFixed(2),
      term: term.label,
      interest: interest.toFixed(2),
      total: total.toFixed(2)
    });

    wx.showToast({
      title: '计算完成',
      icon: 'success'
    });
  },

  saveHistory(item) {
    let history = this.data.history || [];
    history.unshift(item);
    
    if (history.length > 5) {
      history = history.slice(0, 5);
    }

    this.setData({
      history
    });

    try {
      wx.setStorageSync('calculator_history', history);
    } catch (error) {
      console.error('保存历史记录失败:', error);
    }
  },

  loadHistory() {
    try {
      const history = wx.getStorageSync('calculator_history') || [];
      this.setData({
        history
      });
    } catch (error) {
      console.error('加载历史记录失败:', error);
    }
  },

  clearHistory() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有计算历史吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            history: []
          });
          try {
            wx.removeStorageSync('calculator_history');
            wx.showToast({
              title: '已清空',
              icon: 'success'
            });
          } catch (error) {
            console.error('清空历史记录失败:', error);
          }
        }
      }
    });
  },

  useHistory(e) {
    const index = e.currentTarget.dataset.index;
    const item = this.data.history[index];
    
    if (item) {
      this.setData({
        amount: item.amount,
        rate: item.rate,
        result: null
      });

      wx.showToast({
        title: '已加载历史记录',
        icon: 'success'
      });
    }
  }
});
