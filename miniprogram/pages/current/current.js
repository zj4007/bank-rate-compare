const app = getApp();

Page({
  data: {
    productList: [],
    allProducts: [],
    searchKeyword: '',
    updateTime: '',
    dataSource: '',
    productCount: 0,
    topRates: [],
    sortTerm: 'rate',
    sortOrder: 'desc',
    loading: false,
    highestRate: '0.00',
    rateIncrease: '0.00',
    bankCount: 0
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadData() {
    // 内置快照 = 从数据库同步的最新真实数据，作为默认来源与兜底
    const snapshot = app.getRatesSnapshot();
    const snapshotData = (snapshot && Array.isArray(snapshot.current) && snapshot.current.length > 0)
      ? snapshot.current
      : null;
    const snapshotTime = (snapshot && snapshot.syncedAt) || '';

    // 1. 先用缓存/内置快照立即渲染，页面秒开
    const cached = app.globalData.ratesCache && app.globalData.ratesCache.current;
    const instant = (cached && cached.length > 0) ? cached : snapshotData;
    if (instant && instant.length > 0) {
      this.applyData(instant, '最新数据', snapshotTime);
    } else {
      this.setData({ loading: true });
    }

    // 2. 后台刷新实时数据
    try {
      const fresh = await app.request({ url: '/current/list', silent: true, timeout: 6000 });
      if (Array.isArray(fresh) && fresh.length > 0 && !app.globalData.lastRequestWasOffline) {
        app.globalData.ratesCache = app.globalData.ratesCache || {};
        app.globalData.ratesCache.current = fresh;
        this.applyData(fresh, '实时数据');
      } else if (!instant) {
        this.setData({ loading: false, productList: [], allProducts: [], productCount: 0, updateTime: '暂无数据' });
      }
    } catch (error) {
      console.warn('实时数据不可用，使用内置最新数据:', error);
      if (!instant) {
        this.setData({ loading: false, productList: [], allProducts: [], productCount: 0, updateTime: '暂无数据' });
      }
    }
    this.setData({ loading: false });
  },

  applyData(data, source, snapshotTime) {
    if (!Array.isArray(data) || data.length === 0) {
      this.setData({
        loading: false,
        dataSource: source,
        productList: [],
        allProducts: [],
        productCount: 0,
        updateTime: '暂无数据'
      });
      return;
    }

    const formattedData = data.map(item => ({
      id: item.id,
      bankName: item.bank_name,
      productName: item.product_name || '活期理财',
      rate: item.rate,
      minAmount: item.min_amount,
      updateTime: this.formatTime(item.update_time)
    }));

    const latestTime = data.reduce((latest, item) => {
      const time = new Date(item.update_time).getTime();
      return Number.isFinite(time) && time > latest ? time : latest;
    }, 0);

    this.setData({
      dataSource: source,
      allProducts: formattedData,
      updateTime: latestTime ? this.formatDateTime(latestTime) : (snapshotTime || this.data.updateTime || ''),
      loading: false
    });

    this.calculateTopRates();
    this.applyFilterAndSort();
  },

  calculateTopRates() {
    const { allProducts } = this.data;
    const topRates = allProducts
      .map(item => ({
        bankName: item.bankName,
        rate: item.rate,
        rateValue: parseFloat(item.rate)
      }))
      .sort((a, b) => b.rateValue - a.rateValue)
      .slice(0, 3)
      .map(item => item.bankName);

    const highestRate = allProducts.length > 0 ? Math.max(...allProducts.map(item => parseFloat(item.rate))).toFixed(2) : '0.00';
    const rateIncrease = allProducts.length > 0 ? (Math.max(...allProducts.map(item => parseFloat(item.rate))) - Math.min(...allProducts.map(item => parseFloat(item.rate)))).toFixed(2) : '0.00';
    const bankCount = allProducts.length;

    this.setData({ topRates, highestRate, rateIncrease, bankCount });
  },

  onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    this.applyFilterAndSort();
  },

  onSearchConfirm(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    this.applyFilterAndSort();
  },

  clearSearch() {
    this.setData({ searchKeyword: '' });
    this.applyFilterAndSort();
  },

  applyFilterAndSort() {
    let { allProducts, searchKeyword, sortTerm, sortOrder, topRates } = this.data;

    let filtered = [...allProducts];

    if (searchKeyword) {
      const keyword = searchKeyword.toLowerCase();
      filtered = filtered.filter(item => 
        item.bankName.toLowerCase().includes(keyword) ||
        item.productName.toLowerCase().includes(keyword)
      );
    }

    filtered.sort((a, b) => {
      const valA = parseFloat(a.rate);
      const valB = parseFloat(b.rate);
      return sortOrder === 'desc' ? valB - valA : valA - valB;
    });

    filtered = filtered.map(item => ({
      ...item,
      isTop: topRates.includes(item.bankName)
    }));

    this.setData({
      productList: filtered,
      productCount: filtered.length
    });
  },

  sortData(e) {
    const term = e.currentTarget.dataset.term;
    let { sortTerm, sortOrder } = this.data;

    if (sortTerm === term) {
      sortOrder = sortOrder === 'desc' ? 'asc' : 'desc';
    } else {
      sortTerm = term;
      sortOrder = 'desc';
    }

    this.setData({ sortTerm, sortOrder });
    this.applyFilterAndSort();
  },

  viewDetail(e) {
    const item = e.currentTarget.dataset.item;
    wx.navigateTo({
      url: `/pages/detail/detail?type=current&id=${item.id}`
    });
  },

  formatTime(time) {
    const date = new Date(time);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  },

  getCurrentTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },

  formatDateTime(timestamp) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },

  onShareAppMessage() {
    return {
      title: '活钱理财 - 银行活期利率实时排行',
      path: '/pages/current/current'
    };
  },

  onShareTimeline() {
    return { title: '活钱理财 - 银行活期利率实时排行' };
  }
});
