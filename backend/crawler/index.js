const ICBCExchangeCrawler = require('./ICBCExchangeCrawler');
const ICBCFixedCrawler = require('./ICBCFixedCrawler');
const CCBExchangeCrawler = require('./CCBExchangeCrawler');
const ABCFixedCrawler = require('./ABCFixedCrawler');
const BOCExchangeCrawler = require('./BOCExchangeCrawler');
const BOCFixedCrawler = require('./BOCFixedCrawler');
const BOCOMExchangeCrawler = require('./BOCOMExchangeCrawler');
const CMBExchangeCrawler = require('./CMBExchangeCrawler');
const CMBFixedCrawler = require('./CMBFixedCrawler');
const CMBCertificateCrawler = require('./CMBCertificateCrawler');
const SPDBExchangeCrawler = require('./SPDBExchangeCrawler');
const CIBExchangeCrawler = require('./CIBExchangeCrawler');
const logger = require('../utils/logger');

const crawlers = [
  new ICBCExchangeCrawler(),
  new ICBCFixedCrawler(),
  new CCBExchangeCrawler(),
  new ABCFixedCrawler(),
  new BOCExchangeCrawler(),
  new BOCFixedCrawler(),
  new BOCOMExchangeCrawler(),
  new CMBExchangeCrawler(),
  new CMBFixedCrawler(),
  new CMBCertificateCrawler(),
  new SPDBExchangeCrawler(),
  new CIBExchangeCrawler()
];

async function runAllCrawlers() {
  logger.info('开始执行所有爬虫任务...');
  
  const results = [];
  
  for (const crawler of crawlers) {
    try {
      const count = await crawler.crawl();
      results.push({ crawler: crawler.constructor.name, count, status: 'success' });
    } catch (error) {
      results.push({ crawler: crawler.constructor.name, count: 0, status: 'failed', error: error.message });
    }
  }
  
  logger.info('所有爬虫任务执行完成:', results);
  return results;
}

async function runCrawlerByType(type) {
  logger.info(`开始执行 ${type} 类型爬虫任务...`);
  
  const typeCrawlers = crawlers.filter(c => c.constructor.name.includes(type));
  const results = [];
  
  for (const crawler of typeCrawlers) {
    try {
      const count = await crawler.crawl();
      results.push({ crawler: crawler.constructor.name, count, status: 'success' });
    } catch (error) {
      results.push({ crawler: crawler.constructor.name, count: 0, status: 'failed', error: error.message });
    }
  }
  
  logger.info(`${type} 类型爬虫任务执行完成:`, results);
  return results;
}

if (require.main === module) {
  const type = process.argv[2];
  
  if (type) {
    runCrawlerByType(type)
      .then(() => process.exit(0))
      .catch((error) => {
        logger.error('爬虫执行失败:', error);
        process.exit(1);
      });
  } else {
    runAllCrawlers()
      .then(() => process.exit(0))
      .catch((error) => {
        logger.error('爬虫执行失败:', error);
        process.exit(1);
      });
  }
}

module.exports = { runAllCrawlers, runCrawlerByType };
