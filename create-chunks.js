const fs = require('fs');
const path = require('path');

// 读取输入脚本
const inputScript = fs.readFileSync('./input/t2v-intro-script.txt', 'utf-8');

// 按 chunk_ 分割
const chunks = inputScript.split(/chunk_\d+:/).filter(c => c.trim());

console.log(`检测到 ${chunks.length} 个分块\n`);

// 创建输出目录结构
const chunksDir = './output/chunks';
if (!fs.existsSync(chunksDir)) {
  fs.mkdirSync(chunksDir, { recursive: true });
}

// 为每个分块创建目录和 narration.txt
chunks.forEach((chunkContent, index) => {
  const lines = chunkContent.trim().split('\n');
  const titleLine = lines[0];
  const content = lines.slice(1).join('\n').trim();
  
  const chunkDir = path.join(chunksDir, `chunk_${index}`);
  if (!fs.existsSync(chunkDir)) {
    fs.mkdirSync(chunkDir, { recursive: true });
  }
  
  // 写入口播稿
  const narrationPath = path.join(chunkDir, 'narration.txt');
  fs.writeFileSync(narrationPath, content, 'utf-8');
  
  console.log(`✓ Chunk ${index}: ${titleLine}`);
});

console.log('\n所有分块目录创建完成！');
console.log('下一步：为每个分块生成音频和设计幻灯片');
