const mysql = require('mysql2/promise');
const tutorials = require('../data/tutorials');
require('dotenv').config();

async function populateTutorials() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'bank_rate_compare'
    });

    console.log('已连接到数据库');

    for (const tutorial of tutorials) {
      try {
        const query = `
          INSERT INTO tutorials 
          (title, subtitle, category, difficulty, reading_time, summary, tags, content, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const values = [
          tutorial.title,
          tutorial.subtitle,
          tutorial.category,
          tutorial.difficulty,
          tutorial.reading_time,
          tutorial.summary,
          tutorial.tags,
          tutorial.content,
          'published'
        ];

        await connection.query(query, values);
        console.log(`已插入文章: ${tutorial.title}`);
      } catch (error) {
        console.error(`插入文章失败: ${tutorial.title}`, error.message);
      }
    }

    await connection.end();
    console.log('存款技巧教学文章数据填充完成！');
  } catch (error) {
    console.error('数据填充失败:', error);
    process.exit(1);
  }
}

populateTutorials();
