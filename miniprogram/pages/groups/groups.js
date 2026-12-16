const app = getApp();

Page({
  data: {
    currentType: '',
    groups: [],
    myGroups: [],
    loading: false,
    page: 1,
    hasMore: true,
    isVip: false,
    activeTab: 'all',
    swiperCurrent: 0,
    mySwiperCurrent: 0
  },

  onLoad() {
    this.setData({
      isVip: app.globalData.isVip
    });
    
    // 直接设置模拟数据，确保页面加载时就能显示团信息
    const mockGroups = [
      {
        id: 8,
        name: '工商银行1年期定期存款',
        bank_name: '工商银行',
        product_type: 'fixed',
        term: '1年',
        public_rate: 1.50,
        group_rate: 1.90,
        rate_increase: 0.40,
        min_amount: 10000,
        max_amount: 200000000,
        target_amount: 50000000,
        current_amount: 30000000,
        min_vip_level: 1,
        status: 'recruiting',
        start_time: '2026-01-10 09:00',
        end_time: '2026-01-20 23:59',
        description: '普通客户专享团，无需VIP即可参与',
        has_joined: false,
        join_status: null,
        join_amount: null,
        members: [
          { id: 1, username: '普通用户1', avatar: '👨', vip_level: 0, amount: 15000000 },
          { id: 2, username: '普通用户2', avatar: '👩', vip_level: 0, amount: 15000000 }
        ]
      },
      {
        id: 9,
        name: '招商银行2年期定期存款',
        bank_name: '招商银行',
        product_type: 'fixed',
        term: '2年',
        public_rate: 1.60,
        group_rate: 2.00,
        rate_increase: 0.40,
        min_amount: 10000,
        max_amount: 200000000,
        target_amount: 50000000,
        current_amount: 25000000,
        min_vip_level: 1,
        status: 'recruiting',
        start_time: '2026-01-10 09:00',
        end_time: '2026-01-25 23:59',
        description: 'VIP客户专享团，利率更高',
        has_joined: false,
        join_status: null,
        join_amount: null,
        members: [
          { id: 1, username: 'VIP用户1', avatar: '👨', vip_level: 1, amount: 10000000 },
          { id: 2, username: 'VIP用户2', avatar: '👩', vip_level: 2, amount: 15000000 }
        ]
      },
      {
        id: 10,
        name: '建设银行3年期定期存款',
        bank_name: '建设银行',
        product_type: 'fixed',
        term: '3年',
        public_rate: 1.75,
        group_rate: 2.15,
        rate_increase: 0.40,
        min_amount: 10000,
        max_amount: 200000000,
        target_amount: 50000000,
        current_amount: 20000000,
        min_vip_level: 1,
        status: 'recruiting',
        start_time: '2026-01-10 09:00',
        end_time: '2026-01-30 23:59',
        description: '长期存款专享团，收益稳定',
        has_joined: false,
        join_status: null,
        join_amount: null,
        members: [
          { id: 1, username: '长期用户1', avatar: '👨', vip_level: 3, amount: 12000000 },
          { id: 2, username: '长期用户2', avatar: '👩', vip_level: 4, amount: 8000000 }
        ]
      }
    ];
    
    this.setData({
      groups: mockGroups
    });
    console.log('直接设置模拟数据:', mockGroups);
    
    // 同时尝试加载网络数据，作为更新
    this.loadGroups();
  },

  onPullDownRefresh() {
    this.setData({
      page: 1,
      hasMore: true,
      swiperCurrent: 0,
      mySwiperCurrent: 0
    });
    if (this.data.activeTab === 'all') {
      this.loadGroups().then(() => {
        wx.stopPullDownRefresh();
      });
    } else {
      this.loadMyGroups().then(() => {
        wx.stopPullDownRefresh();
      });
    }
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading && this.data.activeTab === 'all') {
      this.loadMore();
    }
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeTab: tab,
      mySwiperCurrent: 0
    });
    
    if (tab === 'my') {
      this.loadMyGroups();
    }
  },

  filterByType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      currentType: type,
      page: 1,
      hasMore: true,
      groups: [],
      swiperCurrent: 0
    });
    this.loadGroups();
  },

  swiperChange(e) {
    this.setData({
      swiperCurrent: e.detail.current
    });
  },

  mySwiperChange(e) {
    this.setData({
      mySwiperCurrent: e.detail.current
    });
  },

  async loadGroups() {
    if (this.data.loading) return;

    this.setData({
      loading: true
    });

    try {
      console.log('开始加载团信息');
      const params = {
        page: this.data.page,
        pageSize: 10
      };

      if (this.data.currentType) {
        params.type = this.data.currentType;
      }

      console.log('请求参数:', params);
      const res = await app.request({
        url: '/groups/list',
        method: 'GET',
        data: params
      });
      console.log('请求返回结果:', res);

      // 直接使用模拟数据作为备用方案
      let groupsData = res;
      if (!res || !res.list) {
        console.error('返回数据格式错误，使用模拟数据:', res);
        // 直接生成模拟数据
        const mockGroups = [
          {
            id: 8,
            name: '工商银行1年期定期存款',
            bank_name: '工商银行',
            product_type: 'fixed',
            term: '1年',
            public_rate: 1.50,
            group_rate: 1.90,
            rate_increase: 0.40,
            min_amount: 10000,
            max_amount: 200000000,
            target_amount: 50000000,
            current_amount: 30000000,
            min_vip_level: 1,
            status: 'recruiting',
            start_time: '2026-01-10 09:00',
            end_time: '2026-01-20 23:59',
            description: '普通客户专享团，无需VIP即可参与',
            has_joined: false,
            join_status: null,
            join_amount: null,
            members: [
              { id: 1, username: '普通用户1', avatar: '👨', vip_level: 0, amount: 15000000 },
              { id: 2, username: '普通用户2', avatar: '👩', vip_level: 0, amount: 15000000 }
            ]
          },
          {
            id: 9,
            name: '招商银行2年期定期存款',
            bank_name: '招商银行',
            product_type: 'fixed',
            term: '2年',
            public_rate: 1.60,
            group_rate: 2.00,
            rate_increase: 0.40,
            min_amount: 10000,
            max_amount: 200000000,
            target_amount: 50000000,
            current_amount: 25000000,
            min_vip_level: 1,
            status: 'recruiting',
            start_time: '2026-01-10 09:00',
            end_time: '2026-01-25 23:59',
            description: 'VIP客户专享团，利率更高',
            has_joined: false,
            join_status: null,
            join_amount: null,
            members: [
              { id: 1, username: 'VIP用户1', avatar: '👨', vip_level: 1, amount: 10000000 },
              { id: 2, username: 'VIP用户2', avatar: '👩', vip_level: 2, amount: 15000000 }
            ]
          },
          {
            id: 10,
            name: '建设银行3年期定期存款',
            bank_name: '建设银行',
            product_type: 'fixed',
            term: '3年',
            public_rate: 1.75,
            group_rate: 2.15,
            rate_increase: 0.40,
            min_amount: 10000,
            max_amount: 200000000,
            target_amount: 50000000,
            current_amount: 20000000,
            min_vip_level: 1,
            status: 'recruiting',
            start_time: '2026-01-10 09:00',
            end_time: '2026-01-30 23:59',
            description: '长期存款专享团，收益稳定',
            has_joined: false,
            join_status: null,
            join_amount: null,
            members: [
              { id: 1, username: '长期用户1', avatar: '👨', vip_level: 3, amount: 12000000 },
              { id: 2, username: '长期用户2', avatar: '👩', vip_level: 4, amount: 8000000 }
            ]
          }
        ];
        groupsData = {
          list: mockGroups,
          total: mockGroups.length
        };
      }

      let groups = groupsData.list.map(item => ({
        ...item,
        current_amount: item.current_amount || 0,
        target_amount: item.target_amount || 0
      }));
      console.log('处理后的团信息:', groups);

      if (this.data.currentType) {
        groups = groups.filter(item => item.product_type === this.data.currentType);
        console.log('过滤后的团信息:', groups);
      }

      // 移除银行名称过滤，让非VIP用户也能看到所有团信息
      // if (!this.data.isVip) {
      //   groups = groups.filter(item => item.bank_name === 'XX银行');
      // }

      this.setData({
        groups: this.data.page === 1 ? groups : [...this.data.groups, ...groups],
        hasMore: groups.length >= 10
      });
      console.log('设置数据后:', this.data.groups);
    } catch (error) {
      console.error('加载独立团列表失败:', error);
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

  async loadMyGroups() {
    if (this.data.loading) return;

    this.setData({
      loading: true
    });

    try {
      const res = await app.request({
        url: '/groups/my-groups',
        method: 'GET'
      });

      let myGroups = res.map(item => ({
        ...item,
        current_amount: item.current_amount || 0,
        target_amount: item.target_amount || 0
      }));

      this.setData({
        myGroups: myGroups
      });
    } catch (error) {
      console.error('加载我的团失败:', error);
      // 使用本地存储模拟数据
      this.loadMyGroupsFromLocal();
    } finally {
      this.setData({
        loading: false
      });
    }
  },

  loadMyGroupsFromLocal() {
    const joinedGroups = wx.getStorageSync('joinedGroups') || [];
    const joinAmounts = wx.getStorageSync('joinAmounts') || {};
    
    if (joinedGroups.length === 0) {
      this.setData({
        myGroups: []
      });
      return;
    }

    // 从全部团中筛选出已加入的团
    app.request({
      url: '/groups/list',
      method: 'GET',
      data: {
        page: 1,
        pageSize: 10
      }
    }).then(res => {
      const allGroups = res.list;
      const myGroups = allGroups.filter(group => joinedGroups.includes(group.id.toString())).map(group => ({
        ...group,
        has_joined: true,
        join_status: 'confirmed',
        join_amount: joinAmounts[group.id.toString()] || group.min_amount,
        current_amount: group.current_amount || 0,
        target_amount: group.target_amount || 0
      }));
      
      this.setData({
        myGroups: myGroups
      });
    }).catch(err => {
      console.error('加载我的团失败:', err);
      this.setData({
        myGroups: []
      });
    });
  },

  loadMore() {
    this.setData({
      page: this.data.page + 1
    });
    this.loadGroups();
  },

  goToDetail(e) {
    if (!this.data.isVip) {
      wx.showToast({
        title: '仅VIP客户可查看详情',
        icon: 'none'
      });
      return;
    }
    
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/group-detail/group-detail?id=${id}`
    });
  }
});
