const express = require('express');
const router = express.Router();

const mockBanks = {
  current: ['工商银行', '建设银行', '农业银行', '中国银行', '招商银行', '交通银行', '邮储银行', '兴业银行', '中信银行', '浦发银行', '民生银行', '光大银行', '平安银行', '华夏银行', '北京银行', '广发银行', '浙商银行', '恒丰银行', '渤海银行', '长沙银行', '宁波银行', '上海银行', '成都银行', '微众银行', '网商银行'],
  fixed: ['工商银行', '建设银行', '农业银行', '中国银行', '招商银行', '交通银行', '邮储银行', '兴业银行', '中信银行', '浦发银行', '民生银行', '光大银行', '平安银行', '华夏银行', '北京银行', '广发银行', '浙商银行', '恒丰银行', '渤海银行', '长沙银行', '宁波银行', '上海银行', '成都银行', '微众银行', '网商银行', '三湘银行'],
  usd: ['兴业银行', '浦发银行', '北京银行', '恒丰银行', '渤海银行', '长沙银行', '上海银行', '成都银行']
};

const mockTerms = {
  current: ['活期'],
  fixed: ['6个月', '1年', '2年', '3年', '5年'],
  usd: ['1个月', '3个月', '6个月', '1年', '2年']
};

function generateMockTrendData(type, bank, term, days) {
  const data = [];
  const today = new Date();
  
  let baseRate;
  let rateRange;
  
  if (type === 'current') {
    baseRate = 1.5;
    rateRange = 0.5;
  } else if (type === 'fixed') {
    baseRate = 1.5;
    rateRange = 0.8;
  } else if (type === 'usd') {
    baseRate = 2.5;
    rateRange = 1.0;
  }
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    const randomFactor = (Math.random() - 0.5) * 2;
    const rate = (baseRate + randomFactor * rateRange).toFixed(2);
    
    data.push({
      date: date.toISOString().split('T')[0],
      rate: parseFloat(rate),
      bank: bank || '全部银行',
      term: term || '全部期限'
    });
  }
  
  return data;
}

router.get('/banks', (req, res) => {
  const { type } = req.query;
  
  if (!type || !mockBanks[type]) {
    return res.json({
      code: -1,
      message: '无效的产品类型'
    });
  }
  
  res.json({
    code: 0,
    data: {
      banks: mockBanks[type]
    }
  });
});

router.get('/terms', (req, res) => {
  const { type } = req.query;
  
  if (!type || !mockTerms[type]) {
    return res.json({
      code: -1,
      message: '无效的产品类型'
    });
  }
  
  res.json({
    code: 0,
    data: {
      terms: mockTerms[type]
    }
  });
});

router.get('/trend', (req, res) => {
  const { type, bank, term, days = 30 } = req.query;
  
  if (!type) {
    return res.json({
      code: -1,
      message: '产品类型不能为空'
    });
  }
  
  const numDays = parseInt(days);
  if (isNaN(numDays) || numDays <= 0 || numDays > 365) {
    return res.json({
      code: -1,
      message: '无效的天数'
    });
  }
  
  const data = generateMockTrendData(type, bank, term, numDays);
  
  res.json({
    code: 0,
    data: data
  });
});

module.exports = router;
