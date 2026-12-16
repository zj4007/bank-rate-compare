const app = getApp();

Page({
  data: {
    share: null,
    comments: [],
    liked: false,
    commentText: '',
    replyToId: null,
    replyToName: null,
    loading: true,
    defaultAvatar: '/images/default-avatar.png'
  },

  onLoad(options) {
    if (options.id) {
      this.shareId = options.id;
      this.loadShareDetail();
      this.loadComments();
    }
  },

  loadShareDetail() {
    wx.request({
      url: `${app.globalData.baseUrl}/api/profit-shares/detail/${this.shareId}`,
      method: 'GET',
      success: (res) => {
        if (res.data.success) {
          this.setData({
            share: res.data.data,
            liked: false
          });
        }
      },
      fail: (error) => {
        console.error('加载分享详情失败:', error);
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        });
      },
      complete: () => {
        this.setData({ loading: false });
      }
    });
  },

  loadComments() {
    wx.request({
      url: `${app.globalData.baseUrl}/api/profit-shares/comments/${this.shareId}`,
      method: 'GET',
      success: (res) => {
        if (res.data.success) {
          const comments = res.data.data.map(comment => ({
            ...comment,
            liked: false
          }));
          this.setData({ comments });
        }
      },
      fail: (error) => {
        console.error('加载评论失败:', error);
      }
    });
  },

  likeShare() {
    wx.request({
      url: `${app.globalData.baseUrl}/api/profit-shares/like`,
      method: 'POST',
      data: {
        user_id: app.globalData.userId || 1,
        share_id: this.shareId
      },
      success: (res) => {
        if (res.data.success) {
          const share = this.data.share;
          this.setData({
            liked: res.data.liked,
            share: {
              ...share,
              likes_count: res.data.liked ? share.likes_count + 1 : share.likes_count - 1
            }
          });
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

  onCommentInput(e) {
    this.setData({
      commentText: e.detail.value
    });
  },

  submitComment() {
    const { commentText, replyToId, replyToName } = this.data;

    if (!commentText.trim()) {
      wx.showToast({
        title: '请输入评论内容',
        icon: 'none'
      });
      return;
    }

    wx.request({
      url: `${app.globalData.baseUrl}/api/profit-shares/comment`,
      method: 'POST',
      data: {
        user_id: app.globalData.userId || 1,
        share_id: this.shareId,
        content: commentText,
        parent_id: replyToId || 0,
        reply_to_user_id: replyToId ? null : null
      },
      success: (res) => {
        if (res.data.success) {
          wx.showToast({
            title: '评论成功',
            icon: 'success'
          });
          this.setData({
            commentText: '',
            replyToId: null,
            replyToName: null
          });
          this.loadComments();
          
          const share = this.data.share;
          this.setData({
            share: {
              ...share,
              comments_count: share.comments_count + 1
            }
          });
        }
      },
      fail: (error) => {
        console.error('评论失败:', error);
        wx.showToast({
          title: '评论失败',
          icon: 'none'
        });
      }
    });
  },

  likeComment(e) {
    const commentId = e.currentTarget.dataset.id;
    
    wx.request({
      url: `${app.globalData.baseUrl}/api/profit-shares/comment/like`,
      method: 'POST',
      data: {
        user_id: app.globalData.userId || 1,
        comment_id: commentId
      },
      success: (res) => {
        if (res.data.success) {
          const comments = this.data.comments.map(comment => {
            if (comment.id === commentId) {
              return {
                ...comment,
                liked: res.data.liked,
                likes_count: res.data.liked ? comment.likes_count + 1 : comment.likes_count - 1
              };
            }
            return comment;
          });
          this.setData({ comments });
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

  replyComment(e) {
    const id = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name;
    
    this.setData({
      replyToId: id,
      replyToName: name,
      commentText: `@${name} `
    });
  },

  sharePost() {
    const share = this.data.share;
    if (!share) return;

    wx.showShareMenu({
      withShareTicket: true,
      success: () => {
        wx.showToast({
          title: '分享成功',
          icon: 'success'
        });

        const sharesCount = (share.shares_count || 0) + 1;
        this.setData({
          share: {
            ...share,
            shares_count: sharesCount
          }
        });
      },
      fail: () => {
        wx.showToast({
          title: '分享失败',
          icon: 'none'
        });
      }
    });
  },

  onShareAppMessage() {
    const share = this.data.share;
    return {
      title: `我的理财收益：¥${share.profit}，${share.rate}%利率`,
      path: `/pages/profit-share-detail/profit-share-detail?id=${share.id}`,
      imageUrl: share.image_url || '/images/share-default.png'
    };
  },

  onShareTimeline() {
    const share = this.data.share;
    return {
      title: `我的理财收益：¥${share.profit}，${share.rate}%利率`,
      query: `id=${share.id}`,
      imageUrl: share.image_url || '/images/share-default.png'
    };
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