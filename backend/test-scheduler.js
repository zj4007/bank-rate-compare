const { updateAllRates, updateExchangeRates, updateCurrentRates, updateFixedRates, updateCertificateRates } = require('./utils/scheduler');

async function testScheduler() {
  console.log('========================================');
  console.log('开始测试数据更新定时任务...');
  console.log('========================================');
  
  try {
    console.log('\n测试1: 更新汇率数据');
    await updateExchangeRates();
    console.log('✓ 汇率数据更新测试通过');
    
    console.log('\n测试2: 更新活期利率数据');
    await updateCurrentRates();
    console.log('✓ 活期利率数据更新测试通过');
    
    console.log('\n测试3: 更新定期存款利率数据');
    await updateFixedRates();
    console.log('✓ 定期存款利率数据更新测试通过');
    
    console.log('\n测试4: 更新大额存单利率数据');
    await updateCertificateRates();
    console.log('✓ 大额存单利率数据更新测试通过');
    
    console.log('\n测试5: 更新所有数据');
    await updateAllRates();
    console.log('✓ 所有数据更新测试通过');
    
    console.log('\n========================================');
    console.log('所有测试通过！');
    console.log('========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('\n========================================');
    console.error('测试失败:', error.message);
    console.error('========================================');
    process.exit(1);
  }
}

testScheduler();
