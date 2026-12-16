const app = getApp();

Page({
  data: {
    currentTab: 'achievements',
    myRank: 0,
    myPoints: 0,
    myAchievements: 0,
    achievements: [],
    unlockedCount: 0,
    totalCount: 0,
    leaderboard: [],
    topThree: [],
    timeRanges: [
      { name: '总榜', value: 'all' },
      { name: '本周', value: 'week' },
      { name: '本月', value: 'month' }
    ],
    currentTimeRange: { name: '总榜', value: 'all' },
    showDetailModal: false,
    currentAchievement: {}
  },

  onLoad() {
    this.loadMyStats();
    this.loadAchievements();
    this.loadLeaderboard();
  },

  onShow() {
    this.loadMyStats();
    if (this.data.currentTab === 'achievements') {
      this.loadAchievements();
    } else {
      this.loadLeaderboard();
    }
  },

  async loadMyStats() {
    try {
      const res = await app.request({
        url: '/gamification/my-stats',
        method: 'GET'
      });

      this.setData({
        myRank: res.rank,
        myPoints: res.points,
        myAchievements: res.achievementCount
      });
    } catch (error) {
      console.error('加载我的统计数据失败:', error);
    }
  },

  async loadAchievements() {
    try {
      const res = await app.request({
        url: '/gamification/achievements',
        method: 'GET'
      });

      const achievements = res.achievements.map(achievement => ({
        ...achievement,
        progress: this.calculateProgress(achievement)
      }));

      this.setData({
        achievements
      });
    } catch (error) {
      console.error('加载成就列表失败:', error);
    }
  },

  calculateProgress(achievement) {
    if (achievement.isUnlocked) return 100;

    const progressMap = {
      'checkin_7': Math.min(100, (achievement.currentValue || 0) / 7 * 100),
      'checkin_30': Math.min(100, (achievement.currentValue || 0) / 30 * 100),
      'checkin_100': Math.min(100, (achievement.currentValue || 0) / 100 * 100),
      'points_100': Math.min(100, (achievement.currentValue || 0) / 100 * 100),
      'points_1000': Math.min(100, (achievement.currentValue || 0) / 1000 * 100),
      'points_10000': Math.min(100, (achievement.currentValue || 0) / 10000 * 100),
      'comment_10': Math.min(100, (achievement.currentValue || 0) / 10 * 100),
      'comment_50': Math.min(100, (achievement.currentValue || 0) / 50 * 100),
      'alert_5': Math.min(100, (achievement.currentValue || 0) / 5 * 100),
      'alert_20': Math.min(100, (achievement.currentValue || 0) / 20 * 100),
      'share_10': Math.min(100, (achievement.currentValue || 0) / 10 * 100),
      'share_50': Math.min(100, (achievement.currentValue || 0) / 50 * 100),
      'vip_month': Math.min(100, (achievement.currentValue || 0) / 1 * 100),
      'vip_year': Math.min(100, (achievement.currentValue || 0) / 12 * 100)
    };

    return Math.round(progressMap[achievement.code] || 0);
  },

  async loadLeaderboard() {
    try {
      const res = await app.request({
        url: '/gamification/leaderboard',
        method: 'GET',
        data: {
          type: 'points',
          timeRange: this.data.currentTimeRange.value
        }
      });

      const leaderboard = res.leaderboard.map((item, index) => ({
        ...item,
        rank: index + 1,
        isMe: item.user_id === app.globalData.userId
      }));

      const topThree = leaderboard.slice(0, 3);
      const rest = leaderboard.slice(3);

      this.setData({
        leaderboard: rest,
        topThree
      });
    } catch (error) {
      console.error('加载排行榜失败:', error);
    }
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === this.data.currentTab) return;

    this.setData({
      currentTab: tab
    });

    if (tab === 'achievements') {
      this.loadAchievements();
    } else {
      this.loadLeaderboard();
    }
  },

  onTimeRangeChange(e) {
    const index = e.detail.value;
    const timeRange = this.data.timeRanges[index];

    this.setData({
      currentTimeRange: timeRange
    });

    this.loadLeaderboard();
  },

  showAchievementDetail(e) {
    const achievement = e.currentTarget.dataset.achievement;

    this.setData({
      currentAchievement: achievement,
      showDetailModal: true
    });
  },

  hideDetail() {
    this.setData({
      showDetailModal: false,
      currentAchievement: {}
    });
  },

  stopPropagation() {
  },

  onReachBottom() {
    if (this.data.currentTab === 'leaderboard' && this.data.leaderboard.length > 0) {
      this.loadMoreLeaderboard();
    }
  },

  async loadMoreLeaderboard() {
    const page = Math.floor((this.data.leaderboard.length + 3) / 10) + 1;

    try {
      const res = await app.request({
        url: '/gamification/leaderboard',
        method: 'GET',
        data: {
          type: 'points',
          timeRange: this.data.currentTimeRange.value,
          page
        }
      });

      const newLeaderboard = res.leaderboard.map((item, index) => ({
        ...item,
        rank: index + 1 + (page - 1) * 10 + 3,
        isMe: item.user_id === app.globalData.userId
      }));

      this.setData({
        leaderboard: [...this.data.leaderboard, ...newLeaderboard]
      });
    } catch (error) {
      console.error('加载更多排行榜失败:', error);
    }
  }
});
