const realDataService = require('./backend/services/realDataService');

const banks = realDataService.top50Banks;
console.log('top50Banks数组长度:', banks.length);
console.log('银行列表:');
banks.forEach((bank, index) => {
  console.log(`${index + 1}. ${bank}`);
});

const uniqueBanks = [...new Set(banks)];
console.log('\n去重后银行数量:', uniqueBanks.length);

if (banks.length !== uniqueBanks.length) {
  console.log('\n发现重复银行:');
  const duplicates = banks.filter((bank, index) => banks.indexOf(bank) !== index);
  console.log(duplicates);
}
