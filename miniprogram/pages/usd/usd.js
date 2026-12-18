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
    dataSource: '',
    loading: false
  },

  onLoad() {
    this.loadData();
  },

  onPullDownRefresh() {
    this.loadData().then(() => { wx.stopPullDownRefresh(); });
  },

  formatMinAmount(val) {
    if (val === null || val === undefined || val === '' || val === 0) return '';
    if (typeof val === 'string') return val;
    const num = Number(val);
    if (num >= 10000) {
      const wan = num / 10000;
      const wanStr = Number.isInteger(wan) ? wan.toString() : wan.toFixed(1).replace(/\.0$/, '');
      return `${wanStr}万元`;
    }
    return `${num}元`;
  },

  async loadData() {
    // 内置快照 = 从数据库同步的最新真实数据，作为默认来源与兜底
    const snapshot = app.getRatesSnapshot();
    const snapshotData = (snapshot && Array.isArray(snapshot.usd) && snapshot.usd.length > 0)
      ? snapshot.usd
      : null;
    const snapshotTime = (snapshot && snapshot.syncedAt) || '';

    // 1. 先用缓存/内置快照立即渲染，页面秒开，不再等网络
    const cached = app.globalData.ratesCache && app.globalData.ratesCache.usd;
    const instant = (cached && cached.length > 0) ? cached : snapshotData;
    if (instant && instant.length > 0) {
      this.applyData(instant, '最新数据', snapshotTime);
    } else {
      this.setData({ loading: true });
    }

    // 2. 后台刷新实时数据，拿到后静默替换
    try {
      const fresh = await app.request({ url: '/usd/list', silent: true, timeout: 6000 });
      if (Array.isArray(fresh) && fresh.length > 0 && !app.globalData.lastRequestWasOffline) {
        app.globalData.ratesCache = app.globalData.ratesCache || {};
        app.globalData.ratesCache.usd = fresh;
        this.applyData(fresh, '实时数据');
      } else if (!instant) {
        this.setData({ loading: false, productList: [], allProducts: [], updateTime: '暂无数据' });
      }
    } catch (error) {
      console.warn('实时数据不可用，使用内置最新数据:', error);
      if (!instant) {
        this.setData({ loading: false, productList: [], allProducts: [], updateTime: '暂无数据' });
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
        updateTime: '暂无数据'
      });
      return;
    }

    const bankMap = new Map();
    data.forEach(item => {
      const bankName = item.bank_name;
      if (!bankMap.has(bankName)) {
        bankMap.set(bankName, { id: item.id, bankName, _terms: [] });
      }
      bankMap.get(bankName)._terms.push({
        term: item.term,
        rate: item.rate,
        minAmount: item.min_amount,
        minAmountText: this.formatMinAmount(item.min_amount)
      });
    });

    const terms = ['1个月', '3个月', '6个月', '1年', '2年', '3年', '5年'];
    const termOrder = Object.fromEntries(terms.map((t, i) => [t, i]));
    const formattedData = Array.from(bankMap.values()).map(bank => ({
      id: bank.id,
      bankName: bank.bankName,
      terms: [...bank._terms].sort((a, b) => (termOrder[a.term] ?? 99) - (termOrder[b.term] ?? 99))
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
    const terms = ['1个月', '3个月', '6个月', '1年', '2年', '3年', '5年'];
    const topRates = {};
    terms.forEach(term => {
      const list = allProducts
        .map(item => {
          const f = item.terms.find(t => t.term === term);
          return f ? { bankName: item.bankName, rate: f.rate } : null;
        })
        .filter(x => x && x.rate != null && x.rate !== '')
        .map(x => ({ ...x, rateValue: parseFloat(x.rate) }))
        .filter(x => !isNaN(x.rateValue))
        .sort((a, b) => b.rateValue - a.rateValue)
        .slice(0, 3);
      topRates[term] = list.map((x, i) => ({ bankName: x.bankName, rank: i + 1 }));
    });
    this.setData({ topRates });
  },

  onSearchInput(e) { this.setData({ searchKeyword: e.detail.value }); this.applyFilterAndSort(); },
  onSearchConfirm(e) { this.setData({ searchKeyword: e.detail.value }); this.applyFilterAndSort(); },
  clearSearch() { this.setData({ searchKeyword: '' }); this.applyFilterAndSort(); },

  sortData(e) {
    const term = e.currentTarget.dataset.term;
    let { sortTerm, sortOrder } = this.data;
    if (sortTerm === term) { sortOrder = sortOrder === 'desc' ? 'asc' : 'desc'; }
    else { sortTerm = term; sortOrder = 'desc'; }
    this.setData({ sortTerm, sortOrder });
    this.applyFilterAndSort();
  },

  applyFilterAndSort() {
    let { sortTerm, sortOrder, allProducts, searchKeyword } = this.data;
    let filtered = [...allProducts];
    if (searchKeyword) {
      const kw = searchKeyword.toLowerCase();
      filtered = filtered.filter(x => x.bankName.toLowerCase().includes(kw));
    }
    filtered.sort((a, b) => {
      const fa = a.terms.find(t => t.term === sortTerm);
      const fb = b.terms.find(t => t.term === sortTerm);
      const ra = fa ? fa.rate : null;
      const rb = fb ? fb.rate : null;
      const ma = ra == null || ra === '';
      const mb = rb == null || rb === '';
      if (ma && mb) return 0;
      if (ma) return 1;
      if (mb) return -1;
      const va = parseFloat(ra), vb = parseFloat(rb);
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return 1;
      if (isNaN(vb)) return -1;
      if (va === vb) return 0;
      return sortOrder === 'desc' ? vb - va : va - vb;
    });
    const topBanks = this.data.topRates[sortTerm] || [];
    filtered = filtered.map(item => {
      const found = topBanks.find(t => t.bankName === item.bankName);
      return { ...item, topRank: found ? found.rank : null };
    });
    this.setData({ productList: filtered });
  },

  formatDateTime(timestamp) {
    const d = new Date(timestamp);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },

  onShareAppMessage() {
    return {
      title: '美元存款 - 银行美元利率排行',
      path: '/pages/usd/usd'
    };
  },

  onShareTimeline() {
    return { title: '美元存款 - 银行美元利率排行' };
  }
});
