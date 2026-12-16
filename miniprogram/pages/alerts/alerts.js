const app = getApp();

Page({
  data: {
    currentTab: 'list',
    alerts: [],
    activeAlerts: 0,
    triggeredAlerts: 0,
    totalAlerts: 0,
    bankOptions: [],
    selectedBank: '',
    formData: {
      type: 'current',
      bankName: '',
      productId: null,
      alertType: 'above',
      targetRate: '',
      changeThreshold: ''
    }
  },

  onLoad() {
    this.loadAlerts();
    this.loadBanks();
  },

  onShow() {
    this.loadAlerts();
  },

  async loadAlerts() {
    try {
      const res = await app.request({
        url: '/alerts/list',
        method: 'GET'
      });

      const alerts = res.alerts;
      const activeAlerts = alerts.filter(a => a.is_active).length;
      const triggeredAlerts = alerts.filter(a => a.triggered_at).length;

      this.setData({
        alerts,
        activeAlerts,
        triggeredAlerts,
        totalAlerts: alerts.length
      });
    } catch (error) {
      console.error('加载预警列表失败:', error);
    }
  },

  async loadBanks() {
    try {
      const res = await app.request({
        url: '/banks/list',
        method: 'GET'
      });

      const bankOptions = [{ name: '全部银行', id: '' }, ...res.banks];
      this.setData({
        bankOptions
      });
    } catch (error) {
      console.error('加载银行列表失败:', error);
    }
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      currentTab: tab
    });
  },

  selectType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      'formData.type': type
    });
  },

  selectCondition(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      'formData.alertType': type
    });
  },

  onBankChange(e) {
    const index = e.detail.value;
    const bank = this.data.bankOptions[index];
    this.setData({
      selectedBank: bank.name,
      'formData.bankName': bank.name
    });
  },

  onTargetRateInput(e) {
    this.setData({
      'formData.targetRate': e.detail.value
    });
  },

  onChangeThresholdInput(e) {
    this.setData({
      'formData.changeThreshold': e.detail.value
    });
  },

  async createAlert() {
    const { type, bankName, alertType, targetRate, changeThreshold } = this.data.formData;

    if (!type || !alertType) {
      wx.showToast({
        title: '请选择预警类型和条件',
        icon: 'none'
      });
      return;
    }

    if ((alertType === 'above' || alertType === 'below') && !targetRate) {
      wx.showToast({
        title: '请输入目标利率',
        icon: 'none'
      });
      return;
    }

    if (alertType === 'change' && !changeThreshold) {
      wx.showToast({
        title: '请输入变化阈值',
        icon: 'none'
      });
      return;
    }

    const rate = parseFloat(targetRate || changeThreshold);
    if (isNaN(rate) || rate <= 0) {
      wx.showToast({
        title: '请输入有效的利率值',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '创建中...'
    });

    try {
      const res = await app.request({
        url: '/alerts/create',
        method: 'POST',
        data: {
          type,
          bankName: bankName || null,
          productId: null,
          targetRate: alertType === 'change' ? null : parseFloat(targetRate),
          alertType,
          changeThreshold: alertType === 'change' ? parseFloat(changeThreshold) : null
        }
      });

      wx.hideLoading();

      wx.showToast({
        title: '创建成功',
        icon: 'success'
      });

      this.setData({
        currentTab: 'list',
        formData: {
          type: 'current',
          bankName: '',
          productId: null,
          alertType: 'above',
          targetRate: '',
          changeThreshold: ''
        },
        selectedBank: ''
      });

      this.loadAlerts();
    } catch (error) {
      wx.hideLoading();
      console.error('创建预警失败:', error);
      wx.showToast({
        title: '创建失败，请重试',
        icon: 'none'
      });
    }
  },

  async toggleAlert(e) {
    const id = e.currentTarget.dataset.id;
    const alert = this.data.alerts.find(a => a.id === id);
    if (!alert) return;

    wx.showLoading({
      title: '更新中...'
    });

    try {
      const res = await app.request(`/alerts/update/${id}`, 'PUT', {
        is_active: !alert.is_active
      });

      wx.hideLoading();

      if (res.code === 0) {
        wx.showToast({
          title: '更新成功',
          icon: 'success'
        });
        this.loadAlerts();
      } else {
        wx.showToast({
          title: res.message || '更新失败',
          icon: 'none'
        });
      }
    } catch (error) {
      wx.hideLoading();
      console.error('更新预警失败:', error);
      wx.showToast({
        title: '更新失败，请重试',
        icon: 'none'
      });
    }
  },

  async deleteAlert(e) {
    const id = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个预警吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({
            title: '删除中...'
          });

          try {
            const res = await app.request(`/alerts/delete/${id}`, 'DELETE');

            wx.hideLoading();

            if (res.code === 0) {
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              });
              this.loadAlerts();
            } else {
              wx.showToast({
                title: res.message || '删除失败',
                icon: 'none'
              });
            }
          } catch (error) {
            wx.hideLoading();
            console.error('删除预警失败:', error);
            wx.showToast({
              title: '删除失败，请重试',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  getTypeName(type) {
    const typeMap = {
      'current': '活钱理财',
      'fixed': '特色定存',
      'usd': '美元存款'
    };
    return typeMap[type] || type;
  },

  getConditionText(alert) {
    const { alertType, targetRate, changeThreshold } = alert;
    if (alertType === 'above') {
      return `利率高于 ${targetRate}%`;
    } else if (alertType === 'below') {
      return `利率低于 ${targetRate}%`;
    } else if (alertType === 'change') {
      return `利率变化超过 ${changeThreshold}%`;
    }
    return '';
  }
});
