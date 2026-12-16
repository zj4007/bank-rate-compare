const app = getApp();

Page({
  data: {
    productList: [],
    allProducts: [],
    searchKeyword: '',
    updateTime: '',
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
    this.setData({ loading: true });

    try {
      const data = await app.request({ url: '/current/list' });
      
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
        allProducts: formattedData,
        updateTime: latestTime ? this.formatDateTime(latestTime) : '',
        loading: false
      });

      this.calculateTopRates();
      this.applyFilterAndSort();
    } catch (error) {
      console.error('加载活钱理财数据失败:', error);
      this.setData({ loading: false });
      wx.showToast({ title: '数据加载失败', icon: 'none' });
    }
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
  }
});
