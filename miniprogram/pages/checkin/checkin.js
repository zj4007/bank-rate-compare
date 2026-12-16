const app = getApp();

Page({
  data: {
    points: 0,
    level: 1,
    levelName: '新手',
    totalPoints: 0,
    nextLevelPoints: 100,
    nextLevelName: '初级',
    progress: 0,
    isChecked: false,
    consecutiveDays: 0,
    monthlyCheckins: 0,
    weekDays: ['日', '一', '二', '三', '四', '五', '六'],
    calendarDays: [],
    reward: '',
    records: [],
    hasLotteryToday: false
  },

  onLoad() {
    this.loadPointsInfo();
    this.loadCheckinStatus();
    this.loadCalendar();
    this.loadRecords();
    this.loadLotteryStatus();
  },

  onShow() {
    this.loadPointsInfo();
  },

  async loadPointsInfo() {
    try {
      const res = await app.request({
        url: '/points/profile',
        method: 'GET'
      });

      this.setData({
        points: res.points,
        level: res.level,
        levelName: res.levelName,
        totalPoints: res.totalPoints,
        nextLevelPoints: res.nextLevelPoints,
        progress: res.progress
      });
    } catch (error) {
      console.error('加载积分信息失败:', error);
    }
  },

  async loadCheckinStatus() {
    try {
      const res = await app.request({
        url: '/checkin/status',
        method: 'GET'
      });

      this.setData({
        isChecked: res.isChecked,
        consecutiveDays: res.consecutiveDays,
        monthlyCheckins: res.monthlyCheckins
      });
    } catch (error) {
      console.error('加载签到状态失败:', error);
    }
  },

  async loadCalendar() {
    try {
      const res = await app.request({
        url: '/checkin/calendar',
        method: 'GET'
      });

      this.setData({
        calendarDays: res.days
      });
    } catch (error) {
      console.error('加载日历失败:', error);
    }
  },

  async loadRecords() {
    try {
      const res = await app.request({
        url: '/points/records',
        method: 'GET',
        data: { page: 1, limit: 10 }
      });

      this.setData({
        records: res.records
      });
    } catch (error) {
      console.error('加载积分记录失败:', error);
    }
  },

  async loadLotteryStatus() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await app.request({
        url: '/gamification/lottery/history',
        method: 'GET',
        data: { page: 1, limit: 1 }
      });

      if (res.records.length > 0) {
        const lastLottery = res.records[0];
        const lastDate = new Date(lastLottery.created_at).toISOString().split('T')[0];
        this.setData({
          hasLotteryToday: lastDate === today
        });
      }
    } catch (error) {
      console.error('加载抽奖状态失败:', error);
    }
  },

  async handleCheckin() {
    if (this.data.isChecked) {
      wx.showToast({
        title: '今日已签到',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '签到中...'
    });

    try {
      const res = await app.request({
        url: '/checkin/checkin',
        method: 'POST'
      });
      wx.hideLoading();

      this.setData({
        isChecked: true,
        consecutiveDays: res.consecutiveDays,
        reward: res.reward || ''
      });

      if (res.points > 0) {
        wx.showToast({
          title: `签到成功，获得${res.points}积分`,
          icon: 'success',
          duration: 2000
        });

        this.loadPointsInfo();
        this.loadCalendar();
        this.loadRecords();
      } else {
        wx.showToast({
          title: res.message || '签到失败',
          icon: 'none'
        });
      }
    } catch (error) {
      wx.hideLoading();
      console.error('签到失败:', error);
      wx.showToast({
        title: '签到失败，请重试',
        icon: 'none'
      });
    }
  },

  async handleLottery() {
    if (!this.data.isChecked) {
      wx.showToast({
        title: '请先签到',
        icon: 'none'
      });
      return;
    }

    if (this.data.hasLotteryToday) {
      wx.showToast({
        title: '今日已抽奖',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '抽奖中...'
    });

    try {
      const res = await app.request({
        url: '/gamification/lottery/daily',
        method: 'POST'
      });
      wx.hideLoading();

      this.setData({
        hasLotteryToday: true
      });

      wx.showToast({
        title: `恭喜获得${res.prize.name}`,
        icon: 'success'
      });

      this.loadPointsInfo();
    } catch (error) {
      wx.hideLoading();
      console.error('抽奖失败:', error);
      wx.showToast({
        title: '抽奖失败，请重试',
        icon: 'none'
      });
    }
  },

  onReachBottom() {
    if (this.data.records.length > 0) {
      this.loadMoreRecords();
    }
  },

  async loadMoreRecords() {
    try {
      const page = Math.floor(this.data.records.length / 10) + 1;
      const res = await app.request({
        url: '/points/records',
        method: 'GET',
        data: { page, limit: 10 }
      });

      this.setData({
        records: [...this.data.records, ...res.records]
      });
    } catch (error) {
      console.error('加载更多积分记录失败:', error);
    }
  }
});
