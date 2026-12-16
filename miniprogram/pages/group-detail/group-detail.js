const app = getApp();

Page({
  data: {
    groupId: null,
    group: {},
    members: [],
    amount: '',
    loading: false,
    subscriptionFee: 0
  },

  onLoad(options) {
    if (options.id) {
      this.setData({
        groupId: options.id
      });
      this.loadGroupDetail();
    }
  },

  onPullDownRefresh() {
    this.loadGroupDetail().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadGroupDetail() {
    if (this.data.loading) return;

    this.setData({
      loading: true
    });

    try {
      // Get join amount from local storage if available
      const joinAmounts = wx.getStorageSync('joinAmounts') || {};
      const savedJoinAmount = joinAmounts[this.data.groupId];
      
      const res = await app.request({
        url: '/groups/detail',
        method: 'GET',
        data: { 
          id: this.data.groupId,
          amount: savedJoinAmount || this.data.amount
        }
      });

      const group = res;
      this.setData({
        group: {
          ...group,
          confirmed_members: group.confirmed_members || 0,
          remaining_spots: group.remaining_spots || 0
        },
        members: group.members || []
      });
    } catch (error) {
      console.error('加载独立团详情失败:', error);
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

  onAmountInput(e) {
    const amount = e.detail.value;
    // Calculate subscription fee (1/10,000 of amount)
    const subscriptionFee = amount ? (parseFloat(amount) * 0.0001).toFixed(2) : 0;
    
    this.setData({
      amount: amount,
      subscriptionFee: subscriptionFee
    });
  },

  async joinGroup() {
    if (this.data.group.has_joined || this.data.loading) {
      return;
    }

    if (!this.data.amount) {
      wx.showToast({
        title: '请输入存款金额',
        icon: 'none'
      });
      return;
    }

    const amount = parseFloat(this.data.amount);

    if (amount < parseFloat(this.data.group.min_amount)) {
      wx.showToast({
        title: `最低存款金额为${this.data.group.min_amount}元`,
        icon: 'none'
      });
      return;
    }

    if (amount > parseFloat(this.data.group.max_amount)) {
      wx.showToast({
        title: `最高存款金额为${this.data.group.max_amount}元`,
        icon: 'none'
      });
      return;
    }

    // Show payment confirmation dialog
    try {
      const subscriptionFee = this.data.subscriptionFee;
      
      const confirmResult = await app.showModal('支付认购费', `为防止恶意认购，您需要支付认购金额的万分之一作为认购费。\n\n认购金额：${this.data.amount}元\n认购费：${subscriptionFee}元\n\n确认支付后即可加入团购。`, {
        confirmText: '确认支付',
        cancelText: '取消'
      });

      if (!confirmResult.confirm) {
        return;
      }

      // Simulate payment process
      wx.showToast({
        title: '支付中...',
        icon: 'loading',
        duration: 1000
      });

      await new Promise(resolve => setTimeout(resolve, 1000));

      // Payment successful
      wx.showToast({
        title: '支付成功',
        icon: 'success',
        duration: 1000
      });

      await new Promise(resolve => setTimeout(resolve, 1000));

      this.setData({
        loading: true
      });

      // Proceed with joining the group
      const res = await app.request({
        url: '/groups/join',
        method: 'POST',
        data: {
          groupId: this.data.groupId,
          amount: this.data.amount
        }
      });

      wx.showToast({
        title: '申请成功，请等待确认',
        icon: 'success'
      });

      setTimeout(() => {
        this.loadGroupDetail();
      }, 1000);
    } catch (error) {
      console.error('加入独立团失败:', error);
      wx.showToast({
        title: '申请失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({
        loading: false
      });
    }
  }
});
