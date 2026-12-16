const puppeteer = require('puppeteer');
const axios = require('axios');
const cheerio = require('cheerio');
const pool = require('../utils/db');
const logger = require('../utils/logger');

const userAgent = process.env.CRAWLER_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

class BaseCrawler {
  constructor(bankName) {
    this.bankName = bankName;
  }

  async getBrowser() {
    return await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  }

  async fetchPage(url, options = {}) {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': userAgent,
          ...options.headers
        },
        timeout: 30000
      });
      return response.data;
    } catch (error) {
      logger.error(`获取页面失败: ${url}`, error);
      throw error;
    }
  }

  async fetchWithPuppeteer(url, selector, options = {}) {
    const browser = await this.getBrowser();
    const page = await browser.newPage();
    
    try {
      await page.setUserAgent(userAgent);
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      
      if (selector) {
        await page.waitForSelector(selector, { timeout: 10000 });
      }
      
      const content = await page.content();
      return content;
    } catch (error) {
      logger.error(`Puppeteer获取页面失败: ${url}`, error);
      throw error;
    } finally {
      await browser.close();
    }
  }

  async saveData(table, data) {
    try {
      const keys = Object.keys(data).join(', ');
      const placeholders = Object.keys(data).map(() => '?').join(', ');
      const values = Object.values(data);

      const sql = `INSERT INTO ${table} (${keys}) VALUES (${placeholders})`;
      await pool.query(sql, values);
      
      return true;
    } catch (error) {
      logger.error(`保存数据失败: ${table}`, error);
      return false;
    }
  }

  async logCrawl(type, status, errorMessage = null, dataCount = 0) {
    try {
      const sql = `
        INSERT INTO crawl_logs (bank_name, type, status, error_message, start_time, end_time, data_count)
        VALUES (?, ?, ?, ?, NOW(), NOW(), ?)
      `;
      await pool.query(sql, [this.bankName, type, status, errorMessage, dataCount]);
    } catch (error) {
      logger.error('记录爬取日志失败', error);
    }
  }
}

module.exports = BaseCrawler;
