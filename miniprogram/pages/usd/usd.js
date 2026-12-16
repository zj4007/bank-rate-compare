const app = getApp();

Page({
  data: {
    productList: [],
    allProducts: [],
    sortTerm: '1个月',
    sortOrder: 'desc',
    searchKeyword: '',
    topRates: {},
    updateTime: '',
    loading: false
  },

  onLoad() {
    this.loadData();
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadData() {
    this.setData({ loading: true });

    try {
      const data = await app.request({ url: '/usd/list' });
      
      const bankMap = new Map();
      
      data.forEach(item => {
        const bankName = item.bank_name;
        const term = item.term;
        const rate = item.rate;
        
        if (!bankMap.has(bankName)) {
          bankMap.set(bankName, {
            id: item.id,
            bankName: bankName,
            rates: {}
          });
        }
        
        bankMap.get(bankName).rates[term] = rate;
      });

      const terms = ['1个月', '3个月', '6个月', '1年', '2年'];
      const formattedData = Array.from(bankMap.values()).map(bank => ({
        id: bank.id,
        bankName: bank.bankName,
        rates: terms.map(term => bank.rates[term] || '-')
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
      console.error('加载美元存款数据失败:', error);
      this.setData({ loading: false });
      wx.showToast({ title: '数据加载失败', icon: 'none' });
    }
  },

  calculateTopRates() {
    const { allProducts } = this.data;
    const terms = ['1个月', '3个月', '6个月', '1年', '2年'];
    const topRates = {};

    terms.forEach((term, termIndex) => {
      const termRates = allProducts
        .map(item => ({
          bankName: item.bankName,
          rate: item.rates[termIndex]
        }))
        .filter(item => item.rate !== '-')
        .map(item => ({
          ...item,
          rateValue: parseFloat(item.rate)
        }))
        .sort((a, b) => b.rateValue - a.rateValue)
        .slice(0, 3);

      topRates[term] = termRates.map(item => item.bankName);
    });

    this.setData({ topRates });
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

  applyFilterAndSort() {
    let { sortTerm, sortOrder, allProducts, searchKeyword } = this.data;
    const terms = ['1个月', '3个月', '6个月', '1年', '2年'];

    let filtered = [...allProducts];

    if (searchKeyword) {
      const keyword = searchKeyword.toLowerCase();
      filtered = filtered.filter(item => 
        item.bankName.toLowerCase().includes(keyword)
      );
    }

    filtered.sort((a, b) => {
      const termIndex = terms.indexOf(sortTerm);
      const rawA = a.rates[termIndex];
      const rawB = b.rates[termIndex];
      const missA = rawA === '-' || rawA === null || rawA === undefined || rawA === '';
      const missB = rawB === '-' || rawB === null || rawB === undefined || rawB === '';

      // 该期限无数据的行始终排在最后，不参与升/降序翻转
      if (missA && missB) return 0;
      if (missA) return 1;
      if (missB) return -1;

      const valA = parseFloat(rawA);
      const valB = parseFloat(rawB);
      if (valA === valB) return 0;
      return sortOrder === 'desc' ? valB - valA : valA - valB;
    });

    const topBanks = this.data.topRates[sortTerm] || [];
    filtered = filtered.map(item => ({
      ...item,
      isTop: topBanks.includes(item.bankName),
      topTermIndex: terms.indexOf(sortTerm)
    }));

    this.setData({ productList: filtered });
  },

  viewDetail(e) {
    const item = e.currentTarget.dataset.item;
    wx.navigateTo({
      url: `/pages/detail/detail?type=usd&id=${item.id}`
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
