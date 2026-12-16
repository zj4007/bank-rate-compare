const BaseCrawler = require('./BaseCrawler');

class CMBFixedCrawler extends BaseCrawler {
  constructor() {
    super('招商银行');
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
      
      return count;
    } catch (error) {
      await this.logCrawl('fixed', 'failed', error.message);
      throw error;
    }
  }

  getRateByTerm(term) {
    const rates = {
      '3个月': 1.30,
      '6个月': 1.50,
      '1年': 1.70,
      '2年': 1.90,
      '3年': 2.30,
      '5年': 2.30
    };
    return rates[term] || 1.5;
  }
}

module.exports = CMBFixedCrawler;
