const app = getApp();

Page({
  data: {
    shares: [],
    currentType: '',
    currentSort: 'latest',
    page: 1,
    loading: false,
    hasMore: true,
    defaultAvatar: '/images/default-avatar.png',
    totalShares: 0,
    totalLikes: 0,
    totalComments: 0
  },

  onLoad() {
    this.loadShares();
  },

  onPullDownRefresh() {
    this.setData({
      page: 1,
      shares: [],
      hasMore: true
    });
    this.loadShares(() => {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadShares();
    }
  },

  loadShares(callback) {
    if (this.data.loading) return;

    this.setData({ loading: true });

    wx.request({
      url: `${app.globalData.baseUrl}/api/profit-shares/list`,
      method: 'GET',
      data: {
        page: this.data.page,
        limit: 10,
        type: this.data.currentType,
        sort: this.data.currentSort
      },
      success: (res) => {
        if (res.data.success) {
          const newShares = res.data.data.map(share => ({
            ...share,
            liked: false,
            isHot: share.likes_count > 50 || share.views_count > 100
          }));

          this.setData({
            shares: this.data.page === 1 ? newShares : [...this.data.shares, ...newShares],
            hasMore: newShares.length >= 10
          });

          if (this.data.page === 1) {
            this.calculateStats(newShares);
          }
        }
      },
      fail: (error) => {
        console.error('加载收益分享失败:', error);
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        });
      },
      complete: () => {
        this.setData({ loading: false });
        if (callback) callback();
      }
    });
  },

  calculateStats(shares) {
    const totalShares = shares.length;
    const totalLikes = shares.reduce((sum, share) => sum + share.likes_count, 0);
    const totalComments = shares.reduce((sum, share) => sum + share.comments_count, 0);

    this.setData({
      totalShares,
      totalLikes,
      totalComments
    });
  },

  filterByType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      currentType: type,
      page: 1,
      shares: [],
      hasMore: true
    });
    this.loadShares();
  },

  sortBy(e) {
    const sort = e.currentTarget.dataset.sort;
    this.setData({
      currentSort: sort,
      page: 1,
      shares: [],
      hasMore: true
    });
    this.loadShares();
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/profit-share-detail/profit-share-detail?id=${id}`
    });
  },

  likeShare(e) {
    const id = e.currentTarget.dataset.id;
    const liked = e.currentTarget.dataset.liked;

    wx.request({
      url: `${app.globalData.baseUrl}/api/profit-shares/like`,
      method: 'POST',
      data: {
        user_id: app.globalData.userId || 1,
        share_id: id
      },
      success: (res) => {
        if (res.data.success) {
          const shares = this.data.shares.map(share => {
            if (share.id === id) {
              return {
                ...share,
                liked: res.data.liked,
                likes_count: res.data.liked ? share.likes_count + 1 : share.likes_count - 1
              };
            }
            return share;
          });

          this.setData({ shares });
        }
      },
      fail: (error) => {
        console.error('点赞失败:', error);
        wx.showToast({
          title: '操作失败',
          icon: 'none'
        });
      }
    });
  },

  goToCreate() {
    if (!app.globalData.userId) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }

    wx.navigateTo({
      url: '/pages/profit-share-create/profit-share-create'
    });
  },

  getTypeName(type) {
    const typeMap = {
      'independent_group': '独立团',
      'special_forces': '特种兵',
      'normal': '普通存款'
    };
    return typeMap[type] || type;
  },

  formatTime(time) {
    const date = new Date(time);
    const now = new Date();
    const diff = now - date;

    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;

    if (diff < minute) {
      return '刚刚';
    } else if (diff < hour) {
      return Math.floor(diff / minute) + '分钟前';
    } else if (diff < day) {
      return Math.floor(diff / hour) + '小时前';
    } else if (diff < 7 * day) {
      return Math.floor(diff / day) + '天前';
    } else {
      return date.toLocaleDateString('zh-CN');
    }
  }
});