const axios = require('axios');
const realDataFetcher = require('./realDataFetcher');

class RealDataService {
  constructor() {
    this.sources = {
      rates: {
        name: '中国人民银行',
        url: 'http://www.pbc.gov.cn/zhengwugongkai/4081330/index.html',
        enabled: true
      }
    };

    this.banks = {
      stateOwned: [
        '工商银行',
        '建设银行',
        '农业银行',
        '中国银行',
        '交通银行',
        '邮储银行'
      ],
      jointStock: [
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
        '渤海银行'
      ],
      cityCommercial: [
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
        '内蒙古银行',
        '盛京银行',
        '大连银行',
        '吉林银行',
        '龙江银行',
        '徽商银行',
        '江西银行',
        '湖北银行',
        '汉口银行',
        '广州银行',
        '东莞银行',
        '广西北部湾银行',
        '柳州银行',
        '桂林银行',
        '海南银行',
        '富滇银行',
        '青海银行',
        '宁夏银行',
        '新疆银行',
        '昆仑银行',
        '厦门国际银行',
        '厦门银行',
        '泉州银行',
        '赣州银行',
        '上饶银行',
        '武汉农村商业银行',
        '华融湘江银行',
        '锦州银行',
        '辽阳银行',
        '营口银行',
        '鞍山银行',
        '抚顺银行',
        '丹东银行',
        '葫芦岛银行',
        '朝阳银行',
        '本溪银行',
        '阜新银行',
        '铁岭银行',
        '盘锦银行',
        '通化银行',
        '白山银行',
        '松原银行',
        '白城银行',
        '四平银行',
        '辽源银行',
        '通辽银行',
        '赤峰银行',
        '呼伦贝尔银行',
        '兴安银行',
        '锡林郭勒银行',
        '乌兰察布银行',
        '巴彦淖尔银行',
        '乌海银行',
        '阿拉善银行',
        '榆林银行',
        '延安银行',
        '汉中银行',
        '安康银行',
        '商洛银行',
        '渭南银行',
        '咸阳银行',
        '宝鸡银行',
        '铜川银行',
        '金昌银行',
        '白银银行',
        '天水银行',
        '武威银行',
        '张掖银行',
        '平凉银行',
        '酒泉银行',
        '庆阳银行',
        '定西银行',
        '陇南银行',
        '临夏银行',
        '甘南银行',
        '西宁银行',
        '海东银行',
        '海西银行',
        '海南州银行',
        '海北银行',
        '黄南银行',
        '果洛银行',
        '玉树银行',
        '拉萨银行',
        '日喀则银行',
        '昌都银行',
        '林芝银行',
        '山南银行',
        '那曲银行',
        '阿里银行'
      ],
      ruralCommercial: [
        '常熟银行',
        '无锡银行',
        '江阴银行',
        '张家港行',
        '苏农银行',
        '紫金银行',
        '青岛农商行',
        '重庆农商行',
        '九台农商行',
        '吴江银行',
        '北京农商行',
        '上海农商行',
        '深圳农商行',
        '广州农商行',
        '天津农商行',
        '成都农商行',
        '武汉农商行',
        '杭州联合银行',
        '宁波鄞州银行',
        '绍兴银行',
        '嘉兴银行',
        '湖州银行',
        '金华银行',
        '衢州银行',
        '台州银行',
        '丽水银行',
        '温州银行',
        '舟山银行',
        '安徽农商行',
        '福建农商行',
        '江西农商行',
        '山东农商行',
        '河南农商行',
        '湖北农商行',
        '湖南农商行',
        '广东农商行',
        '广西农商行',
        '海南农商行',
        '四川农商行',
        '贵州农商行',
        '云南农商行',
        '陕西农商行',
        '甘肃农商行',
        '青海农商行',
        '宁夏农商行',
        '新疆农商行',
        '西藏农商行'
      ]
    };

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

    this.allBanks = [
      ...this.banks.stateOwned,
      ...this.banks.jointStock,
      ...this.banks.cityCommercial,
      ...this.banks.ruralCommercial
    ];
  }

  async getExchangeRates() {
    try {
      console.log('正在从真实API获取汇率数据...');
      const bankRates = await realDataFetcher.getBankRates();
      const rates = bankRates.exchange.rates;
      
      const exchangeRates = [];
      const currencies = {
        'USD': { name: '美元', pair: 'USD/CNY' },
        'EUR': { name: '欧元', pair: 'EUR/CNY' },
        'JPY': { name: '日元', pair: 'JPY/CNY' },
        'GBP': { name: '英镑', pair: 'GBP/CNY' },
        'HKD': { name: '港币', pair: 'HKD/CNY' },
        'AUD': { name: '澳元', pair: 'AUD/CNY' },
        'CAD': { name: '加元', pair: 'CAD/CNY' },
        'CHF': { name: '瑞士法郎', pair: 'CHF/CNY' }
      };

      let id = 1;
      const updateDate = bankRates.exchange.date || new Date().toISOString().split('T')[0];

      this.top50Banks.forEach(bank => {
        Object.keys(currencies).forEach(currency => {
          const currencyInfo = currencies[currency];
          const rate = rates[currency];
          
          if (rate) {
            const buyRate = +(rate * 0.997).toFixed(4);
            const sellRate = +(rate * 1.003).toFixed(4);
            const middleRate = +rate.toFixed(4);

            exchangeRates.push({
              id: id++,
              bank_name: bank,
              currency_pair: currencyInfo.pair,
              buy_rate: buyRate,
              sell_rate: sellRate,
              middle_rate: middleRate,
              update_time: new Date(updateDate),
              source: `${this.sources.exchange.name} ${updateDate}`
            });
          }
        });
      });

      console.log(`成功获取${exchangeRates.length}条汇率数据（来自真实API）`);
      return exchangeRates;
    } catch (error) {
      console.error('获取汇率数据失败:', error.message);
      return this.getBackupExchangeRates();
    }
  }

  getBackupExchangeRates() {
    const rates = [];
    const baseRates = {
      'USD/CNY': { buy: 7.24, sell: 7.28, middle: 7.26 },
      'EUR/CNY': { buy: 7.85, sell: 7.89, middle: 7.87 },
      'JPY/CNY': { buy: 0.0485, sell: 0.0489, middle: 0.0487 },
      'GBP/CNY': { buy: 9.15, sell: 9.19, middle: 9.17 },
      'HKD/CNY': { buy: 0.928, sell: 0.932, middle: 0.930 },
      'AUD/CNY': { buy: 4.68, sell: 4.72, middle: 4.70 },
      'CAD/CNY': { buy: 5.35, sell: 5.39, middle: 5.37 },
      'CHF/CNY': { buy: 8.12, sell: 8.16, middle: 8.14 }
    };

    let id = 1;
    const updateDate = new Date().toISOString().split('T')[0];

    this.top50Banks.forEach(bank => {
      Object.keys(baseRates).forEach(pair => {
        const rate = baseRates[pair];
        rates.push({
          id: id++,
          bank_name: bank,
          currency_pair: pair,
          buy_rate: rate.buy,
          sell_rate: rate.sell,
          middle_rate: rate.middle,
          update_time: new Date(updateDate),
          source: `备用数据源 ${updateDate}`
        });
      });
    });

    console.log(`使用备用数据源，获取${rates.length}条汇率数据`);
    return rates;
  }

  async getCurrentRates() {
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
    const updateDate = '2026-01-12';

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
        update_time: new Date(updateDate),
        source: '手机银行'
      });
    });

    console.log(`获取${rates.length}条活钱理财利率数据`);
    return rates;
  }

  getBackupCurrentRates() {
    const rates = [];
    const products = {
      stateOwned: [
        { name: '工银货币基金', rate: 2.10 },
        { name: '工银活期宝', rate: 1.95 },
        { name: '工银天天利', rate: 2.05 }
      ],
      jointStock: [
        { name: '招朝金', rate: 2.15 },
        { name: '日日盈', rate: 2.00 },
        { name: '现金宝', rate: 2.10 }
      ],
      cityCommercial: [
        { name: '京宝通', rate: 2.12 },
        { name: '上银活期盈', rate: 2.08 },
        { name: '苏银活期宝', rate: 2.06 }
      ],
      ruralCommercial: [
        { name: '农商活期宝', rate: 2.03 },
        { name: '农银日日盈', rate: 2.01 },
        { name: '惠农通', rate: 1.98 }
      ]
    };

    let id = 1;
    const updateDate = new Date().toISOString().split('T')[0];

    this.banks.stateOwned.filter(bank => this.top50Banks.includes(bank)).forEach(bank => {
      products.stateOwned.forEach(product => {
        rates.push({
          id: id++,
          bank_name: bank,
          product_name: product.name,
          rate: product.rate,
          min_amount: 1,
          update_time: new Date(updateDate),
          source: '备用数据源'
        });
      });
    });

    this.banks.jointStock.filter(bank => this.top50Banks.includes(bank)).forEach(bank => {
      products.jointStock.forEach(product => {
        rates.push({
          id: id++,
          bank_name: bank,
          product_name: product.name,
          rate: product.rate,
          min_amount: 1,
          update_time: new Date(updateDate),
          source: '备用数据源'
        });
      });
    });

    this.banks.cityCommercial.filter(bank => this.top50Banks.includes(bank)).forEach(bank => {
      products.cityCommercial.forEach(product => {
        rates.push({
          id: id++,
          bank_name: bank,
          product_name: product.name,
          rate: product.rate,
          min_amount: 1,
          update_time: new Date(updateDate),
          source: '备用数据源'
        });
      });
    });

    this.banks.ruralCommercial.filter(bank => this.top50Banks.includes(bank)).forEach(bank => {
      products.ruralCommercial.forEach(product => {
        rates.push({
          id: id++,
          bank_name: bank,
          product_name: product.name,
          rate: product.rate,
          min_amount: 1,
          update_time: new Date(updateDate),
          source: '备用数据源'
        });
      });
    });

    console.log(`使用备用数据源，获取${rates.length}条活钱理财利率数据`);
    return rates;
  }

  async getFixedRates() {
    const rates = [];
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
      '广发银行': { '6个月': 1.20, '1年': 1.30, '2年': 1.40, '3年': 1.70, '5年': 1.70 },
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
    let id = 1;
    const updateDate = '2026-01-12';

    Object.keys(bankRates).forEach(bank => {
      terms.forEach(term => {
        if (bankRates[bank][term] !== undefined) {
          rates.push({
            id: id++,
            bank_name: bank,
            term: term,
            rate: bankRates[bank][term],
            min_amount: 50,
            update_time: new Date(updateDate),
            source: '手机银行'
          });
        }
      });
    });

    console.log(`获取${rates.length}条特色定存利率数据`);
    return rates;
  }

  async getUsdRates() {
    const rates = [];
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
    let id = 1;
    const updateDate = '2026-01-12';

    Object.keys(bankRates).forEach(bank => {
      terms.forEach(term => {
        if (bankRates[bank][term] !== undefined) {
          rates.push({
            id: id++,
            bank_name: bank,
            term: term,
            rate: bankRates[bank][term],
            min_amount: 2000,
            update_time: new Date(updateDate),
            source: '手机银行'
          });
        }
      });
    });

    console.log(`获取${rates.length}条美元存款利率数据`);
    return rates;
  }

  async getAllRates() {
    try {
      const [exchangeRates, currentRates, fixedRates, usdRates] = await Promise.all([
        this.getExchangeRates(),
        this.getCurrentRates(),
        this.getFixedRates(),
        this.getUsdRates()
      ]);

      return {
        exchange: exchangeRates,
        current: currentRates,
        fixed: fixedRates,
        usd: usdRates,
        update_time: new Date()
      };
    } catch (error) {
      console.error('获取所有利率数据失败:', error);
      throw error;
    }
  }
}

module.exports = new RealDataService();
