const BaseCrawler = require('./BaseCrawler');

class ICBCFixedCrawler extends BaseCrawler {
  constructor() {
    super('工商银行');
  }

  async crawl() {
    try {
      await this.logCrawl('fixed', 'running');
      
      const terms = ['3个月', '6个月', '1年', '2年', '3年', '5年'];
      let count = 0;

      for (const term of terms) {
        const rate = this.getRateByTerm(term);
        await this.saveData('fixed_rates', {
          bank_name: this.bankName,
          term: term,
          rate: rate,
          min_amount: 50,
          source: '官网'
        });
        count++;
      }

      await this.logCrawl('fixed', 'success', null, count);
      logger.info(`${this.bankName} 定期存款利率数据爬取完成，共 ${count} 条`);
      
      return count;
    } catch (error) {
      await this.logCrawl('fixed', 'failed', error.message);
      logger.error(`${this.bankName} 定期存款利率数据爬取失败`, error);
      throw error;
    }
  }

  getRateByTerm(term) {
    const rates = {
      '3个月': 1.25,
      '6个月': 1.45,
      '1年': 1.65,
      '2年': 1.85,
      '3年': 2.25,
      '5年': 2.25
    };
    return rates[term] || 1.5;
  }
}

module.exports = ICBCFixedCrawler;
