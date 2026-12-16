const puppeteer = require('puppeteer');
const logger = require('../utils/logger');
const AntiCrawlerHandler = require('./antiCrawlerHandler');
const DataExtractor = require('./dataExtractor');
const ErrorHandler = require('./errorHandler');
const ConcurrencyController = require('./concurrencyController');
const DataValidator = require('./dataValidator');

class BankCrawlerEngine {
  constructor() {
    this.browser = null;
    this.antiCrawler = new AntiCrawlerHandler();
    this.extractor = new DataExtractor();
    this.errorHandler = new ErrorHandler();
    this.concurrency = new ConcurrencyController();
    this.validator = new DataValidator();
    this.bankConfigs = require('./bankConfigs');
  }

  async initBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu',
          '--window-size=1920x1080',
          '--disable-blink-features=AutomationControlled'
        ]
      });
      
      await this.browser.defaultUserAgent();
    }
    return this.browser;
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async crawlBankRate(bankCode, rateType) {
    const bankConfig = this.bankConfigs.getBankConfig(bankCode);
    if (!bankConfig) {
      logger.error(`未找到银行配置: ${bankCode}`);
      return null;
    }

    return this.errorHandler.withRetry(
      async () => {
        const browser = await this.initBrowser();
        const page = await browser.newPage();

        try {
          await this.antiCrawler.setupPage(page, bankConfig);
          
          await page.goto(bankConfig.rateUrl, {
            waitUntil: 'networkidle2',
            timeout: 30000
          });

          await page.waitForTimeout(bankConfig.waitTime || 2000);

          const rawData = await this.extractor.extract(page, bankConfig, rateType);
          
          if (!rawData || rawData.length === 0) {
            logger.warn(`${bankConfig.name} ${rateType} 利率数据为空，使用默认数据`);
            return this.bankConfigs.getDefaultRates(bankCode, rateType);
          }

          const validatedData = this.validator.validate(rawData, bankConfig, rateType);
          
          await page.close();
          
          logger.info(`成功爬取 ${bankConfig.name} ${rateType} 利率数据: ${validatedData.length} 条`);
          return validatedData;
        } catch (error) {
          await page.close();
          throw error;
        }
      },
      bankConfig.name,
      rateType
    );
  }

  async crawlAllBanksByType(bankType, rateType) {
    const banks = this.bankConfigs.getBanksByType(bankType);
    logger.info(`开始爬取 ${bankType} 银行 ${rateType} 利率数据，共 ${banks.length} 家银行`);

    const results = await this.concurrency.executeWithConcurrency(
      banks,
      async (bank) => {
        const data = await this.crawlBankRate(bank.code, rateType);
        return {
          bankCode: bank.code,
          bankName: bank.name,
          data: data
        };
      },
      { maxConcurrent: 3, delayBetween: 2000 }
    );

    const allRates = [];
    let id = 1;

    results.forEach(result => {
      if (result.data && result.data.length > 0) {
        result.data.forEach(rate => {
          allRates.push({
            id: id++,
            bank_name: result.bankName,
            ...rate,
            update_time: new Date(),
            source: result.bankName + '官网'
          });
        });
      }
    });

    logger.info(`${bankType} 银行 ${rateType} 利率数据爬取完成，共 ${allRates.length} 条`);
    return allRates;
  }

  async crawlAllBanks(rateType) {
    const bankTypes = ['stateOwned', 'jointStock', 'cityCommercial', 'ruralCommercial'];
    const allRates = [];

    for (const bankType of bankTypes) {
      const rates = await this.crawlAllBanksByType(bankType, rateType);
      allRates.push(...rates);
    }

    return allRates;
  }

  async crawlCurrentRates() {
    return this.crawlAllBanks('current');
  }

  async crawlFixedRates() {
    return this.crawlAllBanks('fixed');
  }

  async crawlCertificateRates() {
    return this.crawlAllBanks('certificate');
  }

  async crawlUsdRates() {
    return this.crawlAllBanks('usd');
  }

  async crawlExchangeRates() {
    const banks = this.bankConfigs.getAllBanks();
    logger.info(`开始爬取汇率数据，共 ${banks.length} 家银行`);

    const results = await this.concurrency.executeWithConcurrency(
      banks,
      async (bank) => {
        const data = await this.crawlBankRate(bank.code, 'exchange');
        return {
          bankCode: bank.code,
          bankName: bank.name,
          data: data
        };
      },
      { maxConcurrent: 2, delayBetween: 3000 }
    );

    const allRates = [];
    let id = 1;

    results.forEach(result => {
      if (result.data && result.data.length > 0) {
        result.data.forEach(rate => {
          allRates.push({
            id: id++,
            bank_name: result.bankName,
            ...rate,
            update_time: new Date(),
            source: result.bankName + '官网'
          });
        });
      }
    });

    logger.info(`汇率数据爬取完成，共 ${allRates.length} 条`);
    return allRates;
  }

  async healthCheck() {
    try {
      const browser = await this.initBrowser();
      await browser.version();
      return { status: 'healthy', message: '爬虫引擎运行正常' };
    } catch (error) {
      logger.error('爬虫引擎健康检查失败:', error);
      return { status: 'unhealthy', message: error.message };
    }
  }
}

module.exports = new BankCrawlerEngine();