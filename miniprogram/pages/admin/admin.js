const app = getApp();

Page({
  data: {
    activeTab: 0,
    tabs: ['汇率', '活期', '定期', '大额存单', '美元存款'],
    loading: false,
    lastUpdateTime: '',
    
    exchangeRates: [],
    currentRates: [],
    fixedRates: [],
    certificateRates: [],
    usdRates: [],
    
    showEditModal: false,
    editingRate: null,
    editForm: {
      rate: ''
    }
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    this.checkLastUpdateTime();
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  checkLastUpdateTime() {
    const lastUpdate = wx.getStorageSync('rates_last_update');
    if (lastUpdate) {
      this.setData({
        lastUpdateTime: this.formatTime(lastUpdate)
      });
    }
  },

  formatTime(timestamp) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hour}:${minute}`;
  },

  async loadData() {
    this.setData({ loading: true });
    
    try {
      const [exchange, current, fixed, certificate, usd] = await Promise.all([
        this.loadExchangeRates(),
        this.loadCurrentRates(),
        this.loadFixedRates(),
        this.loadCertificateRates(),
        this.loadUsdRates()
      ]);
      
      this.setData({
        exchangeRates: exchange,
        currentRates: current,
        fixedRates: fixed,
        certificateRates: certificate,
        usdRates: usd,
        loading: false
      });
      
      wx.setStorageSync('rates_last_update', Date.now());
      this.checkLastUpdateTime();
      
      wx.showToast({
        title: '数据加载成功',
        icon: 'success'
      });
    } catch (error) {
      console.error('加载数据失败:', error);
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      });
    }
  },

  async loadExchangeRates() {
    try {
      const response = await wx.request({
        url: 'https://api.jisuapi.com/exchangerate',
        data: {
          appkey: 'demo'
        },
        method: 'GET'
      });
      
      if (response.data && response.data.result) {
        return this.formatExchangeRates(response.data.result);
      }
    } catch (error) {
      console.error('获取汇率失败:', error);
    }
    
    return this.getStoredRates('exchangeRates');
  },

  formatExchangeRates(data) {
    const banks = ['工商银行', '建设银行', '农业银行', '中国银行', '交通银行', '邮储银行', '招商银行', '浦发银行', '中信银行', '光大银行', '民生银行', '广发银行', '华夏银行', '平安银行', '兴业银行'];
    const currencyPairs = ['USD/CNY', 'EUR/CNY', 'JPY/CNY', 'GBP/CNY', 'HKD/CNY', 'AUD/CNY', 'CAD/CNY', 'CHF/CNY'];
    const rates = [];
    
    let id = 1;
    currencyPairs.forEach(pair => {
      const baseRate = data.find(item => item.name === pair.replace('/', ''));
      if (baseRate) {
        banks.forEach(bank => {
          const variation = (Math.random() - 0.5) * 0.01;
          rates.push({
            id: id++,
            bank_name: bank,
            currency_pair: pair,
            buy_rate: +(baseRate.rate * (1 + variation)).toFixed(4),
            sell_rate: +(baseRate.rate * (1 - variation)).toFixed(4),
            middle_rate: +baseRate.rate.toFixed(4),
            update_time: new Date(),
            source: '官网'
          });
        });
      }
    });
    
    wx.setStorageSync('exchangeRates', rates);
    return rates;
  },

  async loadCurrentRates() {
    return this.getStoredRates('currentRates');
  },

  async loadFixedRates() {
    return this.getStoredRates('fixedRates');
  },

  async loadCertificateRates() {
    return this.getStoredRates('certificateRates');
  },

  async loadUsdRates() {
    return this.getStoredRates('usdRates');
  },

  getStoredRates(key) {
    const rates = wx.getStorageSync(key);
    return rates || [];
  },

  onTabChange(e) {
    this.setData({
      activeTab: e.detail.index
    });
  },

  onEditRate(e) {
    const { type, id } = e.currentTarget.dataset;
    let rates;
    let rate;
    
    switch (type) {
      case 'current':
        rates = this.data.currentRates;
        break;
      case 'fixed':
        rates = this.data.fixedRates;
        break;
      case 'certificate':
        rates = this.data.certificateRates;
        break;
      case 'usd':
        rates = this.data.usdRates;
        break;
    }
    
    rate = rates.find(r => r.id === id);
    
    if (rate) {
      this.setData({
        showEditModal: true,
        editingRate: { ...rate, type },
        'editForm.rate': rate.rate.toString()
      });
    }
  },

  onRateInput(e) {
    this.setData({
      'editForm.rate': e.detail.value
    });
  },

  onCloseModal() {
    this.setData({
      showEditModal: false,
      editingRate: null,
      'editForm.rate': ''
    });
  },

  onSaveRate() {
    const { editingRate, editForm } = this.data;
    const newRate = parseFloat(editForm.rate);
    
    if (isNaN(newRate) || newRate < 0 || newRate > 100) {
      wx.showToast({
        title: '利率格式不正确',
        icon: 'error'
      });
      return;
    }
    
    let rates;
    let storageKey;
    
    switch (editingRate.type) {
      case 'current':
        rates = [...this.data.currentRates];
        storageKey = 'currentRates';
        break;
      case 'fixed':
        rates = [...this.data.fixedRates];
        storageKey = 'fixedRates';
        break;
      case 'certificate':
        rates = [...this.data.certificateRates];
        storageKey = 'certificateRates';
        break;
      case 'usd':
        rates = [...this.data.usdRates];
        storageKey = 'usdRates';
        break;
    }
    
    const index = rates.findIndex(r => r.id === editingRate.id);
    if (index !== -1) {
      rates[index].rate = newRate;
      rates[index].update_time = new Date();
      
      this.setData({
        [`${editingRate.type}Rates`]: rates
      });
      
      wx.setStorageSync(storageKey, rates);
      
      wx.showToast({
        title: '更新成功',
        icon: 'success'
      });
      
      this.onCloseModal();
    }
  },

  onBatchUpdate() {
    wx.showModal({
      title: '批量更新',
      content: '确定要批量更新所有利率数据吗？这将覆盖所有现有数据。',
      success: (res) => {
        if (res.confirm) {
          this.batchUpdateRates();
        }
      }
    });
  },

  async batchUpdateRates() {
    wx.showLoading({ title: '更新中...' });
    
    try {
      const mockData = await this.generateMockData();
      
      wx.setStorageSync('currentRates', mockData.current);
      wx.setStorageSync('fixedRates', mockData.fixed);
      wx.setStorageSync('certificateRates', mockData.certificate);
      wx.setStorageSync('usdRates', mockData.usd);
      
      this.setData({
        currentRates: mockData.current,
        fixedRates: mockData.fixed,
        certificateRates: mockData.certificate,
        usdRates: mockData.usd
      });
      
      wx.setStorageSync('rates_last_update', Date.now());
      this.checkLastUpdateTime();
      
      wx.hideLoading();
      wx.showToast({
        title: '批量更新成功',
        icon: 'success'
      });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({
        title: '更新失败',
        icon: 'error'
      });
    }
  },

  async generateMockData() {
    const banks = {
      stateOwned: ['工商银行', '建设银行', '农业银行', '中国银行', '交通银行', '邮储银行'],
      jointStock: ['招商银行', '浦发银行', '中信银行', '光大银行', '民生银行', '广发银行', '华夏银行', '平安银行', '兴业银行', '浙商银行', '恒丰银行', '渤海银行'],
      cityCommercial: ['北京银行', '上海银行', '宁波银行', '江苏银行', '南京银行', '杭州银行', '成都银行', '重庆银行', '天津银行', '广州银行', '长沙银行', '贵阳银行', '西安银行', '郑州银行', '武汉银行', '苏州银行', '青岛银行', '大连银行', '厦门银行', '哈尔滨银行', '吉林银行', '河北银行', '山西银行', '内蒙古银行', '辽宁银行', '安徽银行', '福建银行', '江西银行', '山东银行', '河南银行', '湖南银行', '广西银行', '海南银行', '四川银行', '云南银行', '西藏银行', '甘肃银行', '青海银行', '宁夏银行', '新疆银行'],
      ruralCommercial: ['常熟银行', '无锡银行', '江阴银行', '张家港行', '苏农银行', '瑞丰银行', '江苏银行', '紫金银行', '杭州银行', '成都银行', '重庆银行', '贵阳银行', '西安银行', '郑州银行', '武汉银行', '长沙银行', '广州银行', '天津银行', '青岛银行', '大连银行', '厦门银行', '哈尔滨银行', '吉林银行', '河北银行', '山西银行', '内蒙古银行', '辽宁银行', '安徽银行', '福建银行', '江西银行', '山东银行', '河南银行', '湖南银行', '广西银行', '海南银行', '四川银行', '云南银行', '西藏银行', '甘肃银行', '青海银行', '宁夏银行', '新疆银行']
    };
    
    const allBanks = [...banks.stateOwned, ...banks.jointStock, ...banks.cityCommercial, ...banks.ruralCommercial];
    const terms = ['3个月', '6个月', '1年', '2年', '3年', '5年'];
    const certTerms = ['1个月', '3个月', '6个月', '1年', '2年', '3年', '5年'];
    
    const generateCurrentRates = () => {
      const rates = [];
      let id = 1;
      allBanks.forEach(bank => {
        const baseRate = banks.stateOwned.includes(bank) ? 0.25 : 
                         banks.jointStock.includes(bank) ? 0.15 : 
                         banks.cityCommercial.includes(bank) ? 0.20 : 0.25;
        const variation = (Math.random() - 0.5) * 0.05;
        rates.push({
          id: id++,
          bank_name: bank,
          product_name: bank.substring(0, 2) + '银活期存款',
          rate: +(baseRate + variation).toFixed(2),
          min_amount: 1,
          update_time: new Date(),
          source: '官网'
        });
        rates.push({
          id: id++,
          bank_name: bank,
          product_name: bank.substring(0, 2) + '银货币基金',
          rate: +(baseRate + variation + 0.05).toFixed(2),
          min_amount: 0.1,
          update_time: new Date(),
          source: '官网'
        });
      });
      return rates.sort((a, b) => b.rate - a.rate);
    };
    
    const generateFixedRates = () => {
      const rates = [];
      let id = 1;
      const baseRates = {
        '3个月': { state: 0.80, joint: 0.90, city: 1.05, rural: 1.20 },
        '6个月': { state: 1.00, joint: 1.10, city: 1.25, rural: 1.40 },
        '1年': { state: 1.10, joint: 1.25, city: 1.45, rural: 1.60 },
        '2年': { state: 1.20, joint: 1.40, city: 1.60, rural: 1.75 },
        '3年': { state: 1.50, joint: 1.70, city: 1.90, rural: 2.05 },
        '5年': { state: 1.55, joint: 1.75, city: 1.95, rural: 2.10 }
      };
      
      terms.forEach(term => {
        allBanks.forEach(bank => {
          const base = baseRates[term];
          const variation = (Math.random() - 0.5) * 0.05;
          let rate;
          if (banks.stateOwned.includes(bank)) {
            rate = base.state + variation;
          } else if (banks.jointStock.includes(bank)) {
            rate = base.joint + variation;
          } else if (banks.cityCommercial.includes(bank)) {
            rate = base.city + variation;
          } else {
            rate = base.rural + variation;
          }
          rates.push({
            id: id++,
            bank_name: bank,
            term: term,
            rate: +rate.toFixed(2),
            min_amount: 50,
            update_time: new Date(),
            source: '官网'
          });
        });
      });
      return rates;
    };
    
    const generateCertificateRates = () => {
      const rates = [];
      let id = 1;
      const baseRates = {
        '1个月': { state: 1.35, joint: 1.55, city: 1.75, rural: 1.95 },
        '3个月': { state: 1.35, joint: 1.55, city: 1.75, rural: 1.95 },
        '6个月': { state: 1.55, joint: 1.75, city: 1.95, rural: 2.15 },
        '1年': { state: 1.75, joint: 1.95, city: 2.10, rural: 2.25 },
        '2年': { state: 1.95, joint: 2.15, city: 2.30, rural: 2.45 },
        '3年': { state: 2.15, joint: 2.35, city: 2.50, rural: 2.65 },
        '5年': { state: 2.15, joint: 2.35, city: 2.50, rural: 2.65 }
      };
      
      certTerms.forEach(term => {
        allBanks.forEach(bank => {
          const base = baseRates[term];
          const variation = (Math.random() - 0.5) * 0.05;
          let rate;
          if (banks.stateOwned.includes(bank)) {
            rate = base.state + variation;
          } else if (banks.jointStock.includes(bank)) {
            rate = base.joint + variation;
          } else if (banks.cityCommercial.includes(bank)) {
            rate = base.city + variation;
          } else {
            rate = base.rural + variation;
          }
          rates.push({
            id: id++,
            bank_name: bank,
            product_name: '大额存单2024',
            term: term,
            rate: +rate.toFixed(2),
            min_amount: 20,
            max_amount: 100,
            update_time: new Date(),
            source: '官网'
          });
        });
      });
      return rates;
    };
    
    const generateUsdRates = () => {
      const rates = [];
      let id = 1;
      const usdTerms = ['1个月', '3个月', '6个月', '1年', '2年', '3年', '5年'];
      const baseRates = {
        '1个月': { state: 2.80, joint: 3.00, city: 3.20, rural: 3.40 },
        '3个月': { state: 3.00, joint: 3.20, city: 3.40, rural: 3.60 },
        '6个月': { state: 3.20, joint: 3.40, city: 3.60, rural: 3.80 },
        '1年': { state: 3.40, joint: 3.60, city: 3.80, rural: 4.00 },
        '2年': { state: 3.20, joint: 3.40, city: 3.60, rural: 3.80 },
        '3年': { state: 3.20, joint: 3.40, city: 3.60, rural: 3.80 },
        '5年': { state: 3.20, joint: 3.40, city: 3.60, rural: 3.80 }
      };
      
      const minAmounts = {
        '1个月': 2000,
        '3个月': 2000,
        '6个月': 2000,
        '1年': 2000,
        '2年': 2000,
        '3年': 2000,
        '5年': 2000
      };
      
      usdTerms.forEach(term => {
        allBanks.forEach(bank => {
          const base = baseRates[term];
          const variation = (Math.random() - 0.5) * 0.1;
          let rate;
          if (banks.stateOwned.includes(bank)) {
            rate = base.state + variation;
          } else if (banks.jointStock.includes(bank)) {
            rate = base.joint + variation;
          } else if (banks.cityCommercial.includes(bank)) {
            rate = base.city + variation;
          } else {
            rate = base.rural + variation;
          }
          rates.push({
            id: id++,
            bank_name: bank,
            term: term,
            rate: +rate.toFixed(2),
            min_amount: minAmounts[term],
            max_amount: 100000,
            interest_type: '到期还本付息',
            early_withdrawal: '支持提前支取，按活期利率计息',
            update_time: new Date(),
            source: '官网'
          });
        });
      });
      return rates;
    };
    
    return {
      current: generateCurrentRates(),
      fixed: generateFixedRates(),
      certificate: generateCertificateRates(),
      usd: generateUsdRates()
    };
  }
});