const app = getApp();

Page({
  data: {
    currentTab: 'current',
    bankIndex: 0,
    bankOptions: ['全部银行'],
    termIndex: 0,
    termOptions: ['全部期限'],
    timeRangeIndex: 0,
    timeRangeOptions: [
      { label: '近7天', value: 7 },
      { label: '近30天', value: 30 },
      { label: '近90天', value: 90 },
      { label: '近180天', value: 180 },
      { label: '近1年', value: 365 }
    ],
    loading: false,
    chartData: [],
    currentRate: 0,
    rateChange: 0,
    maxRate: 0,
    minRate: 0,
    midRate: 0,
    avgRate: 0,
    rateRange: 0,
    maxRateDate: '',
    minRateDate: ''
  },

  onLoad() {
    this.loadBanks();
    this.loadTerms();
    this.loadChartData();
  },

  async loadBanks() {
    try {
      const type = this.data.currentTab;
      const res = await app.request(`/rates/banks?type=${type}`, 'GET');
      
      if (res.code === 0) {
        this.setData({
          bankOptions: ['全部银行', ...res.data.banks]
        });
      }
    } catch (error) {
      console.error('加载银行列表失败:', error);
    }
  },

  async loadTerms() {
    try {
      const type = this.data.currentTab;
      const res = await app.request(`/rates/terms?type=${type}`, 'GET');
      
      if (res.code === 0) {
        this.setData({
          termOptions: ['全部期限', ...res.data.terms]
        });
      }
    } catch (error) {
      console.error('加载期限列表失败:', error);
    }
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    
    this.setData({
      currentTab: tab,
      bankIndex: 0,
      termIndex: 0
    });
    
    this.loadBanks();
    this.loadTerms();
    this.loadChartData();
  },

  onBankChange(e) {
    this.setData({
      bankIndex: parseInt(e.detail.value)
    });
    this.loadChartData();
  },

  onTermChange(e) {
    this.setData({
      termIndex: parseInt(e.detail.value)
    });
    this.loadChartData();
  },

  onTimeRangeChange(e) {
    this.setData({
      timeRangeIndex: parseInt(e.detail.value)
    });
    this.loadChartData();
  },

  async loadChartData() {
    this.setData({
      loading: true
    });

    try {
      const type = this.data.currentTab;
      const bank = this.data.bankOptions[this.data.bankIndex];
      const term = this.data.termOptions[this.data.termIndex];
      const days = this.data.timeRangeOptions[this.data.timeRangeIndex].value;

      const params = {
        type,
        days
      };

      if (bank !== '全部银行') {
        params.bank = bank;
      }

      if (term !== '全部期限') {
        params.term = term;
      }

      const res = await app.request({
        url: '/rates/trend',
        method: 'GET',
        data: params
      });

      this.processChartData(res);
    } catch (error) {
      console.error('加载图表数据失败:', error);
    } finally {
      this.setData({
        loading: false
      });
    }
  },

  processChartData(data) {
    if (!data || data.length === 0) {
      this.setData({
        chartData: [],
        currentRate: 0,
        rateChange: 0,
        maxRate: 0,
        minRate: 0,
        midRate: 0,
        avgRate: 0,
        rateRange: 0,
        maxRateDate: '',
        minRateDate: ''
      });
      return;
    }

    const rates = data.map(item => parseFloat(item.rate));
    const maxRate = Math.max(...rates);
    const minRate = Math.min(...rates);
    const midRate = ((maxRate + minRate) / 2).toFixed(2);
    const avgRate = (rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(2);
    const rateRange = (maxRate - minRate).toFixed(2);

    const maxRateItem = data.find(item => parseFloat(item.rate) === maxRate);
    const minRateItem = data.find(item => parseFloat(item.rate) === minRate);

    const currentRate = rates[rates.length - 1];
    const previousRate = rates.length > 1 ? rates[rates.length - 2] : currentRate;
    const rateChange = (currentRate - previousRate).toFixed(2);

    const chartData = data.map((item, index) => {
      const rate = parseFloat(item.rate);
      const y = ((rate - minRate) / (maxRate - minRate || 1)) * 100;
      const x = (index / (data.length - 1 || 1)) * 100;
      const change = index > 0 ? (rate - parseFloat(data[index - 1].rate)).toFixed(2) : 0;

      const date = new Date(item.date);
      const shortDate = `${date.getMonth() + 1}/${date.getDate()}`;

      return {
        ...item,
        rate: rate.toFixed(2),
        y: y.toFixed(2),
        x: x.toFixed(2),
        shortDate,
        change
      };
    });

    this.setData({
      chartData,
      currentRate: currentRate.toFixed(2),
      rateChange: parseFloat(rateChange),
      maxRate: maxRate.toFixed(2),
      minRate: minRate.toFixed(2),
      midRate,
      avgRate,
      rateRange,
      maxRateDate: maxRateItem ? maxRateItem.date : '',
      minRateDate: minRateItem ? minRateItem.date : ''
    });
  }
});
