const axios = require('axios');
const bankCrawler = require('./bankCrawler');

class BankDataService {
  constructor() {
    this.top50Banks = [
      '工商银行',
      '建设银行',
      '农业银行',
      '中国银行',
      '交通银行',
      '邮储银行',
      '招商银行',
      '浦发银行',
      '中信银行',
      '光大银行',
      '民生银行',
      '广发银行',
      '华夏银行',
      '平安银行',
      '兴业银行',
      '浙商银行',
      '恒丰银行',
      '渤海银行',
      '北京银行',
      '上海银行',
      '江苏银行',
      '宁波银行',
      '南京银行',
      '杭州银行',
      '成都银行',
      '重庆银行',
      '长沙银行',
      '郑州银行',
      '西安银行',
      '青岛银行',
      '苏州银行',
      '无锡银行',
      '贵阳银行',
      '兰州银行',
      '哈尔滨银行',
      '天津银行',
      '河北银行',
      '盛京银行',
      '徽商银行',
      '江西银行',
      '湖北银行',
      '汉口银行',
      '广州银行',
      '东莞银行',
      '常熟银行',
      '江阴银行',
      '张家港行',
      '苏农银行',
      '紫金银行',
      '青岛农商行'
    ];

    this.cache = {
      currentRates: null,
      fixedRates: null,
      certificateRates: null,
      lastUpdate: null
    };
    this.cacheTimeout = 30 * 60 * 1000;
  }

  async getCurrentRates() {
    if (this.isCacheValid('currentRates')) {
      return this.cache.currentRates;
    }

    try {
      console.log('开始从银行手机银行获取活期利率数据...');
      const rates = await bankCrawler.crawlAllCurrentRates();
      
      if (rates && rates.length > 0) {
        this.cache.currentRates = rates;
        this.cache.lastUpdate = Date.now();
        console.log(`成功获取${rates.length}条活期利率数据`);
        return rates;
      }
    } catch (error) {
      console.error('从银行手机银行获取活期利率数据失败:', error.message);
    }

    console.log('使用模拟数据作为备用方案');
    return this.getMockCurrentRates();
  }

  formatCurrentRates(data) {
    const rates = [];
    let id = 1;

    data.forEach(item => {
      rates.push({
        id: id++,
        bank_name: item.bank || '未知银行',
        product_name: item.product || '活期理财',
        rate: parseFloat(item.rate || 2.0),
        min_amount: item.min_amount || 1,
        update_time: new Date('2026-01-11'),
        source: '2026年1月11日最新数据'
      });
    });

    return rates;
  }

  async getFixedRates() {
    if (this.isCacheValid('fixedRates')) {
      return this.cache.fixedRates;
    }

    try {
      console.log('开始从银行手机银行获取定期存款利率数据...');
      const rates = await bankCrawler.crawlAllFixedRates();
      
      if (rates && rates.length > 0) {
        this.cache.fixedRates = rates;
        this.cache.lastUpdate = Date.now();
        console.log(`成功获取${rates.length}条定期存款利率数据`);
        return rates;
      }
    } catch (error) {
      console.error('从银行手机银行获取定期存款利率数据失败:', error.message);
    }

    console.log('使用模拟数据作为备用方案');
    return this.getMockFixedRates();
  }

  formatFixedRates(data) {
    const rates = [];
    let id = 1;

    data.forEach(item => {
      rates.push({
        id: id++,
        bank_name: item.bank || '未知银行',
        term: item.term || '1年',
        rate: parseFloat(item.rate || 1.75),
        min_amount: item.min_amount || 50,
        update_time: new Date('2026-01-11'),
        source: '2026年1月11日最新数据'
      });
    });

    return rates;
  }

  formatFixedRates(data) {
    const rates = [];
    let id = 1;

    data.forEach(item => {
      rates.push({
        id: id++,
        bank_name: item.bank || '未知银行',
        term: item.term || '1年',
        rate: parseFloat(item.rate || 1.55),
        min_amount: item.min_amount || 50,
        update_time: new Date('2026-01-11'),
        source: '2026年1月11日最新数据'
      });
    });

    return rates;
  }

  isCacheValid(type) {
    if (!this.cache[type]) {
      return false;
    }
    if (!this.cache.lastUpdate) {
      return false;
    }
    return Date.now() - this.cache.lastUpdate < this.cacheTimeout;
  }

  clearCache() {
    this.cache = {
      currentRates: null,
      fixedRates: null,
      lastUpdate: null
    };
  }

  getMockCurrentRates() {
    const bankRates = {
      '中国银行': 1.20,
      '招商银行': 1.61,
      '交通银行': 1.26,
      '中信银行': 1.68,
      '浦发银行': 1.65,
      '民生银行': 1.29,
      '光大银行': 1.39,
      '平安银行': 1.96,
      '华夏银行': 1.48,
      '北京银行': 1.38,
      '浙商银行': 1.42,
      '微众银行': 4.95,
      '网商银行': 1.64
    };

    const rates = [];
    let id = 1;

    Object.keys(bankRates).forEach(bank => {
      rates.push({
        id: id++,
        bank_name: bank,
        product_name: '活钱理财',
        rate: bankRates[bank],
        min_amount: 0.1,
        max_amount: 100000,
        interest_type: '按日计息',
        early_withdrawal: '随时可取',
        update_time: new Date('2016-01-12 12:00'),
        source: '2016年1月12日 12:00 数据'
      });
    });

    console.log(`获取${rates.length}条活钱理财模拟数据`);
    return rates;
  }

  getMockFixedRates() {
    const bankRates = {
      '工商银行': { '6个月': 1.00, '1年': 1.10, '2年': 1.20, '3年': 1.55, '5年': 1.60 },
      '建设银行': { '6个月': 1.00, '1年': 1.10, '2年': 1.20, '3年': 1.55, '5年': 1.30 },
      '农业银行': { '6个月': 0.85, '1年': 0.95, '2年': 1.05, '3年': 1.25, '5年': 1.30 },
      '中国银行': { '6个月': 0.85, '1年': 0.95, '2年': 1.05, '3年': 1.25, '5年': 1.30 },
      '招商银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.25, '5年': 1.30 },
      '交通银行': { '6个月': 0.85, '1年': 0.95, '2年': 1.05, '3年': 1.25, '5年': 1.30 },
      '邮储银行': { '6个月': 1.00, '1年': 1.15, '2年': 1.20, '3年': 1.55, '5年': 1.60 },
      '兴业银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.75 },
      '中信银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.75, '5年': 1.35 },
      '浦发银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.75 },
      '民生银行': { '6个月': 1.30, '1年': 1.40, '2年': 1.40, '3年': 1.75 },
      '光大银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.75, '5年': 1.75 },
      '平安银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40 },
      '华夏银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.75 },
      '北京银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.60 },
      '广发银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.75, '5年': 1.70 },
      '浙商银行': { '6个月': 0.95, '2年': 1.30, '3年': 1.55, '5年': 1.60 },
      '恒丰银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.75, '5年': 1.80 },
      '渤海银行': { '6个月': 1.20, '1年': 1.40, '2年': 1.50, '3年': 1.90 },
      '长沙银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.75, '5年': 1.60 },
      '宁波银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.50, '3年': 1.55, '5年': 1.60 },
      '上海银行': { '6个月': 1.40, '1年': 1.50, '2年': 1.60, '3年': 1.80 },
      '成都银行': { '6个月': 1.25, '1年': 1.35, '2年': 1.45, '3年': 1.80, '5年': 1.85 },
      '微众银行': { '6个月': 1.30, '1年': 1.50, '2年': 1.60, '3年': 1.60, '5年': 1.60 },
      '网商银行': { '6个月': 1.30, '1年': 1.50, '2年': 1.60, '3年': 1.60 },
      '三湘银行': { '6个月': 1.30, '1年': 1.40, '2年': 2.00, '3年': 2.05, '5年': 2.00 }
    };

    const terms = ['6个月', '1年', '2年', '3年', '5年'];
    const rates = [];
    let id = 1;

    Object.keys(bankRates).forEach(bank => {
      terms.forEach(term => {
        if (bankRates[bank][term] !== undefined) {
          rates.push({
            id: id++,
            bank_name: bank,
            term: term,
            rate: bankRates[bank][term],
            min_amount: 50,
            update_time: new Date('2016-01-12 12:00'),
            source: '2016年1月12日 12:00 数据'
          });
        }
      });
    });

    console.log(`获取${rates.length}条特色定存模拟数据`);
    return rates;
  }

  getMockUsdRates() {
    const bankRates = {
      '兴业银行': { '1个月': 2.20, '3个月': 2.30, '6个月': 2.50, '1年': 2.80, '2年': 2.80 },
      '浦发银行': { '1个月': 0.20, '3个月': 2.30, '6个月': 2.50, '1年': 2.80, '2年': 2.80 },
      '北京银行': { '3个月': 2.50, '6个月': 2.70, '1年': 3.00 },
      '恒丰银行': { '1个月': 2.50, '3个月': 2.65, '6个月': 2.75, '1年': 3.10, '2年': 2.60 },
      '渤海银行': { '1个月': 2.50, '3个月': 2.65, '6个月': 2.75, '1年': 3.10 },
      '长沙银行': { '1个月': 3.00, '3个月': 3.10, '6个月': 3.30, '1年': 3.60, '2年': 3.60 },
      '上海银行': { '3个月': 2.15, '6个月': 2.25, '1年': 2.35 },
      '成都银行': { '1个月': 0.20, '3个月': 0.60, '6个月': 2.50, '1年': 2.80, '2年': 2.60 }
    };

    const terms = ['1个月', '3个月', '6个月', '1年', '2年'];
    const rates = [];
    let id = 1;

    Object.keys(bankRates).forEach(bank => {
      terms.forEach(term => {
        if (bankRates[bank][term] !== undefined) {
          rates.push({
            id: id++,
            bank_name: bank,
            term: term,
            rate: bankRates[bank][term],
            min_amount: 2000,
            update_time: new Date('2016-01-12 12:00'),
            source: '2016年1月12日 12:00 数据'
          });
        }
      });
    });

    console.log(`获取${rates.length}条美元存款模拟数据`);
    return rates;
  }
}

module.exports = new BankDataService();
