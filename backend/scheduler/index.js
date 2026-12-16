const cron = require('node-cron');
const logger = require('../utils/logger');

class Scheduler {
  constructor() {
    this.tasks = [];
  }

  start() {
    logger.info('定时任务调度器启动...');

    this.scheduleDataCleanup();
    this.scheduleDailyCheckinReset();
    this.scheduleRateAlertCheck();
    this.scheduleRecommendationGeneration();
  }

  scheduleDataCleanup() {
    const task = cron.schedule('0 2 * * *', async () => {
      logger.info('开始执行数据清理任务...');
      try {
        const pool = require('../utils/db');
        
        await pool.query(`
          DELETE FROM current_rates 
          WHERE update_time < DATE_SUB(NOW(), INTERVAL 30 DAY)
        `);
        
        await pool.query(`
          DELETE FROM fixed_rates 
          WHERE update_time < DATE_SUB(NOW(), INTERVAL 30 DAY)
        `);
        
        await pool.query(`
          DELETE FROM usd_rates 
          WHERE update_time < DATE_SUB(NOW(), INTERVAL 30 DAY)
        `);
        
        logger.info('数据清理任务完成');
      } catch (error) {
        logger.error('数据清理任务失败:', error);
      }
    }, {
      timezone: 'Asia/Shanghai'
    });

    this.tasks.push(task);
    logger.info('数据清理任务已调度：每天凌晨2点执行');
  }

  scheduleDailyCheckinReset() {
    const task = cron.schedule('0 0 * * *', async () => {
      logger.info('开始执行每日签到状态重置任务...');
      try {
        const pool = require('../utils/db');
        
        await pool.query(`
          UPDATE user_points 
          SET checkin_streak = 0, last_checkin_date = NULL
          WHERE last_checkin_date < DATE_SUB(CURDATE(), INTERVAL 1 DAY)
        `);
        
        logger.info('每日签到状态重置任务完成');
      } catch (error) {
        logger.error('每日签到状态重置任务失败:', error);
      }
    }, {
      timezone: 'Asia/Shanghai'
    });

    this.tasks.push(task);
    logger.info('每日签到状态重置任务已调度：每天凌晨0点执行');
  }

  scheduleRateAlertCheck() {
    const task = cron.schedule('0 */2 * * *', async () => {
      logger.info('开始执行利率预警检查任务...');
      try {
        const pool = require('../utils/db');
        
        const [alerts] = await pool.query(`
          SELECT * FROM rate_alerts 
          WHERE is_active = 1 
          AND is_triggered = 0
        `);
        
        for (const alert of alerts) {
          let currentRate = 0;
          let tableName = '';
          
          if (alert.product_type === 'current') {
            tableName = 'current_rates';
          } else if (alert.product_type === 'fixed') {
            tableName = 'fixed_rates';
          } else if (alert.product_type === 'usd') {
            tableName = 'usd_rates';
          }
          
          if (tableName) {
            const [rates] = await pool.query(`
              SELECT rate FROM ${tableName}
              WHERE bank_name = ? AND term = ?
              ORDER BY update_time DESC LIMIT 1
            `, [alert.bank_name, alert.term]);
            
            if (rates.length > 0) {
              currentRate = parseFloat(rates[0].rate);
              
              let shouldTrigger = false;
              
              if (alert.alert_type === 'above' && currentRate >= alert.target_rate) {
                shouldTrigger = true;
              } else if (alert.alert_type === 'below' && currentRate <= alert.target_rate) {
                shouldTrigger = true;
              }
              
              if (shouldTrigger) {
                await pool.query(`
                  UPDATE rate_alerts 
                  SET is_triggered = 1, triggered_at = NOW()
                  WHERE id = ?
                `, [alert.id]);
                
                logger.info(`利率预警触发: ${alert.bank_name} ${alert.term} 当前利率 ${currentRate}%`);
              }
            }
          }
        }
        
        logger.info('利率预警检查任务完成');
      } catch (error) {
        logger.error('利率预警检查任务失败:', error);
      }
    }, {
      timezone: 'Asia/Shanghai'
    });

    this.tasks.push(task);
    logger.info('利率预警检查任务已调度：每2小时执行一次');
  }

  scheduleRecommendationGeneration() {
    const task = cron.schedule('0 3 * * *', async () => {
      logger.info('开始执行个性化推荐生成任务...');
      try {
        const pool = require('../utils/db');
        
        const [users] = await pool.query(`
          SELECT DISTINCT user_id FROM user_points 
          WHERE total_points > 0
        `);
        
        for (const user of users) {
          const [userHistory] = await pool.query(`
            SELECT product_type, COUNT(*) as count, MAX(view_time) as last_view
            FROM user_browsing_history
            WHERE user_id = ?
            AND view_time > DATE_SUB(NOW(), INTERVAL 30 DAY)
            GROUP BY product_type
          `, [user.user_id]);
          
          const preferences = userHistory.map(h => {
            const lastViewDate = new Date(h.last_view);
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            const recentBonus = lastViewDate > sevenDaysAgo ? 20 : 0;
            
            return {
              type: h.product_type,
              score: Math.min(100, h.count * 10 + recentBonus)
            };
          });
          
          for (const pref of preferences) {
            let tableName = '';
            if (pref.type === 'current') {
              tableName = 'current_rates';
            } else if (pref.type === 'fixed') {
              tableName = 'fixed_rates';
            } else if (pref.type === 'usd') {
              tableName = 'usd_rates';
            }
            
            if (tableName) {
              const [products] = await pool.query(`
                SELECT DISTINCT bank_name, 
                  JSON_ARRAYAGG(JSON_OBJECT('term', term, 'rate', rate)) as terms
                FROM ${tableName}
                GROUP BY bank_name
                ORDER BY MAX(rate) DESC
                LIMIT 5
              `);
              
              for (const product of products) {
                const maxRate = Math.max(...JSON.parse(product.terms).map(t => parseFloat(t.rate)));
                
                const [existing] = await pool.query(`
                  SELECT id FROM personalized_recommendations
                  WHERE user_id = ? AND bank_name = ? AND product_type = ?
                `, [user.user_id, product.bank_name, pref.type]);
                
                if (existing.length === 0) {
                  await pool.query(`
                    INSERT INTO personalized_recommendations 
                    (user_id, bank_name, product_type, terms, rates, match_score, reason, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
                  `, [
                    user.user_id,
                    product.bank_name,
                    pref.type,
                    JSON.stringify(JSON.parse(product.terms).map(t => t.term)),
                    JSON.stringify(JSON.parse(product.terms).map(t => t.rate)),
                    Math.min(95, pref.score + Math.min(30, maxRate * 10)),
                    `基于您对${pref.type === 'current' ? '活钱理财' : pref.type === 'fixed' ? '特色定存' : '美元存款'}的浏览偏好推荐`
                  ]);
                } else {
                  await pool.query(`
                    UPDATE personalized_recommendations 
                    SET match_score = ?, reason = ?, updated_at = NOW()
                    WHERE id = ?
                  `, [
                    Math.min(95, pref.score + Math.min(30, maxRate * 10)),
                    `基于您对${pref.type === 'current' ? '活钱理财' : pref.type === 'fixed' ? '特色定存' : '美元存款'}的浏览偏好推荐`,
                    existing[0].id
                  ]);
                }
              }
            }
          }
        }
        
        logger.info('个性化推荐生成任务完成');
      } catch (error) {
        logger.error('个性化推荐生成任务失败:', error);
      }
    }, {
      timezone: 'Asia/Shanghai'
    });

    this.tasks.push(task);
    logger.info('个性化推荐生成任务已调度：每天凌晨3点执行');
  }

  stop() {
    logger.info('停止所有定时任务...');
    this.tasks.forEach(task => task.stop());
    this.tasks = [];
  }
}

const scheduler = new Scheduler();

if (require.main === module) {
  scheduler.start();
  
  process.on('SIGINT', () => {
    logger.info('收到退出信号，停止调度器...');
    scheduler.stop();
    process.exit(0);
  });
}

module.exports = scheduler;
