const fs = require('fs');
const path = require('path');

const imagesDir = path.join(__dirname, 'miniprogram', 'images');
const outputDir = path.join(__dirname, 'miniprogram', 'images');

const svgFiles = fs.readdirSync(imagesDir).filter(file => file.endsWith('.svg'));

console.log('开始转换 SVG 文件为 base64...');

svgFiles.forEach(svgFile => {
  const svgPath = path.join(imagesDir, svgFile);
  const svgContent = fs.readFileSync(svgPath, 'utf8');
  const base64 = Buffer.from(svgContent).toString('base64');
  const dataUrl = `data:image/svg+xml;base64,${base64}`;
  
  const jsFileName = svgFile.replace('.svg', '.js');
  const jsFilePath = path.join(outputDir, jsFileName);
  
  const jsContent = `module.exports = '${dataUrl}';`;
  
  fs.writeFileSync(jsFilePath, jsContent);
  console.log(`✓ ${svgFile} -> ${jsFileName}`);
});

console.log('转换完成！');
console.log('\n请在 wxml 文件中使用以下方式引用：');
console.log('<image src="{{exchangeIcon}}" />');
console.log('\n并在对应的 js 文件中导入：');
console.log('const exchangeIcon = require("../../images/exchange-icon.js");');