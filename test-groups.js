// 测试脚本：验证独立团数据生成
const fs = require('fs');
const path = require('path');

// 读取app.js文件
const appPath = path.join(__dirname, 'miniprogram', 'app.js');
const appContent = fs.readFileSync(appPath, 'utf8');

// 提取generateGroups函数
const functionMatch = appContent.match(/function generateGroups\(\) \{[\s\S]*?return \{[\s\S]*?\};\s*\}/);

if (functionMatch) {
  const functionStr = functionMatch[0];
  console.log('找到generateGroups函数');
  
  // 创建一个安全的环境来执行函数
  const safeEval = new Function('return ' + functionStr);
  
  try {
    const result = safeEval();
    console.log('团信息生成成功:');
    console.log('总团数:', result.total);
    console.log('团列表:');
    result.list.forEach((group, index) => {
      console.log(`${index + 1}. ${group.name} (${group.bank_name}) - 利率: ${group.group_rate}%`);
      console.log(`   开团金额: ${group.target_amount}元, 已筹: ${group.current_amount}元`);
      console.log(`   状态: ${group.status === 'recruiting' ? '招募中' : '其他'}`);
    });
  } catch (error) {
    console.error('执行函数时出错:', error);
  }
} else {
  console.error('未找到generateGroups函数');
}