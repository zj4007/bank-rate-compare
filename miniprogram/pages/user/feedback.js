const app = getApp();

Page({
  data: {
    feedbackType: 'suggestion',
    content: '',
    contact: '',
    submitting: false,
    types: [
      { value: 'suggestion', label: '功能建议' },
      { value: 'bug', label: 'Bug反馈' },
      { value: 'other', label: '其他问题' }
    ]
  },

  handleTypeChange(e) {
    this.setData({ feedbackType: e.detail.value });
  },

  handleContentInput(e) {
    this.setData({ content: e.detail.value });
  },

  handleContactInput(e) {
    this.setData({ contact: e.detail.value });
  },

  async submitFeedback() {
    const { feedbackType, content, contact } = this.data;
    
    if (!content.trim()) {
      wx.showToast({
        title: '请输入反馈内容',
        icon: 'none'
      });
      return;
    }

    this.setData({ submitting: true });
    
    try {
      // 这里应该调用实际的反馈提交接口
      // 模拟提交成功
      setTimeout(() => {
        this.setData({ submitting: false });
        wx.showModal({
          title: '提交成功',
          content: '感谢您的反馈，我们会认真处理！',
          showCancel: false,
          success: () => {
            wx.navigateBack();
          }
        });
      }, 1000);
    } catch (error) {
      this.setData({ submitting: false });
      wx.showToast({
        title: '提交失败，请重试',
        icon: 'none'
      });
    }
  },

  cancel() {
    wx.navigateBack();
  }
});