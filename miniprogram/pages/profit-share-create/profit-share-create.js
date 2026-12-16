const app = getApp();

Page({
  data: {
    typeOptions: [
      { value: 'independent_group', name: '独立团' },
      { value: 'special_forces', name: '特种兵' },
      { value: 'normal', name: '普通存款' }
    ],
    typeIndex: 0,
    formData: {
      type: 'independent_group',
      bank_name: '',
      product_type: '',
      amount: '',
      rate: '',
      term: '',
      profit: '',
      profit_days: '',
      content: '',
      image_url: '',
      is_anonymous: false
    },
    submitting: false
  },

  onLoad(options) {
    if (options.type) {
      const typeIndex = this.data.typeOptions.findIndex(option => option.value === options.type);
      if (typeIndex !== -1) {
        this.setData({
          typeIndex,
          'formData.type': options.type
        });
      }
    }
  },

  onTypeChange(e) {
    const typeIndex = e.detail.value;
    this.setData({
      typeIndex,
      'formData.type': this.data.typeOptions[typeIndex].value
    });
  },

  onInputChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({
      [`formData.${field}`]: value
    });
  },

  onSwitchChange(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({
      [`formData.${field}`]: e.detail.value
    });
  },

  chooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        this.uploadImage(tempFilePath);
      }
    });
  },

  uploadImage(filePath) {
    wx.showLoading({
      title: '上传中...'
    });

    wx.uploadFile({
      url: `${app.globalData.baseUrl}/api/upload`,
      filePath: filePath,
      name: 'file',
      success: (res) => {
        const data = JSON.parse(res.data);
        if (data.success) {
          this.setData({
            'formData.image_url': data.data.url
          });
          wx.showToast({
            title: '上传成功',
            icon: 'success'
          });
        } else {
          wx.showToast({
            title: '上传失败',
            icon: 'none'
          });
        }
      },
      fail: (error) => {
        console.error('上传失败:', error);
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  deleteImage() {
    this.setData({
      'formData.image_url': ''
    });
  },

  validateForm() {
    const { type, bank_name, product_type, amount, rate, profit } = this.data.formData;

    if (!bank_name.trim()) {
      wx.showToast({
        title: '请输入银行名称',
        icon: 'none'
      });
      return false;
    }

    if (!product_type.trim()) {
      wx.showToast({
        title: '请输入产品类型',
        icon: 'none'
      });
      return false;
    }

    if (!amount || parseFloat(amount) <= 0) {
      wx.showToast({
        title: '请输入有效的存款金额',
        icon: 'none'
      });
      return false;
    }

    if (!rate || parseFloat(rate) <= 0) {
      wx.showToast({
        title: '请输入有效的利率',
        icon: 'none'
      });
      return false;
    }

    if (!profit || parseFloat(profit) <= 0) {
      wx.showToast({
        title: '请输入有效的收益金额',
        icon: 'none'
      });
      return false;
    }

    return true;
  },

  submitShare() {
    if (!this.validateForm()) {
      return;
    }

    this.setData({ submitting: true });

    const submitData = {
      user_id: app.globalData.userId || 1,
      ...this.data.formData,
      amount: parseFloat(this.data.formData.amount),
      rate: parseFloat(this.data.formData.rate),
      profit: parseFloat(this.data.formData.profit),
      profit_days: this.data.formData.profit_days ? parseInt(this.data.formData.profit_days) : null
    };

    wx.request({
      url: `${app.globalData.baseUrl}/api/profit-shares/create`,
      method: 'POST',
      data: submitData,
      success: (res) => {
        if (res.data.success) {
          wx.showToast({
            title: '分享成功',
            icon: 'success',
            duration: 2000
          });

          setTimeout(() => {
            wx.navigateBack();
          }, 2000);
        } else {
          wx.showToast({
            title: res.data.message || '分享失败',
            icon: 'none'
          });
        }
      },
      fail: (error) => {
        console.error('提交分享失败:', error);
        wx.showToast({
          title: '提交失败',
          icon: 'none'
        });
      },
      complete: () => {
        this.setData({ submitting: false });
      }
    });
  }
});