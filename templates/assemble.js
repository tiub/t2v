const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const THEME_DEFAULTS = Object.freeze({
  bgDeep: '#120e0b',
  bgPrimary: '#1a1410',
  bgElevated: '#241b15',
  coverGradient: 'linear-gradient(145deg, #211611 0%, #352117 48%, #5b3925 100%)',
  endGradient: 'linear-gradient(145deg, #2b1b13 0%, #5c3723 52%, #8a5532 100%)'
});

const LEGACY_BACKGROUND_COLORS = Object.freeze({
  '#0f0f1e': THEME_DEFAULTS.bgPrimary,
  '#0a0a14': THEME_DEFAULTS.bgDeep,
  '#161628': THEME_DEFAULTS.bgElevated
});

const LEGACY_BACKGROUND_GRADIENTS = Object.freeze([
  'linear-gradient(160deg, #0a0a1a 0%, #111132 40%, #1a1050 100%)',
  'linear-gradient(160deg, #0a0a1a 0%, #12122a 50%, #1a1040 100%)',
  'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #a855f7 100%)',
  'linear-gradient(135deg, #ea580c 0%, #dc2626 40%, #b91c1c 100%)',
  'linear-gradient(135deg, #ea580c 0%, #dc2626 50%, #b91c1c 100%)'
]);

/**
 * 组装脚本：将所有分块的音频和幻灯片组装为最终的演示文稿
 *
 * 使用方式：
 *   node assemble.js <output-dir> [title]
 *
 * 前置条件：
 *   output/chunks/ 目录下应有 chunk_0/, chunk_1/, ... 子目录
 *   每个子目录包含：
 *     - audio.mp3     分块音频
 *     - slide.html    分块幻灯片 HTML（仅 <section> 内容）
 *
 * 输出：
 *   - output/audio/narration.mp3       合并后的完整音频
 *   - output/slides/presentation.html  组装后的完整演示文稿
 */

async function assemble(config) {
  const {
    outputDir = './output',
    title = 'Presentation'
  } = config;

  const chunksDir = path.join(outputDir, 'chunks');
  const audioOutputDir = path.join(outputDir, 'audio');
  const slidesOutputDir = path.join(outputDir, 'slides');

  // 创建输出目录
  [audioOutputDir, slidesOutputDir].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });

  // ========== 1. 发现所有分块 ==========
  console.log('=== Step 1: Discover Chunks ===');

  if (!fs.existsSync(chunksDir)) {
    throw new Error(`Chunks directory not found: ${chunksDir}`);
  }

  const chunkDirs = fs.readdirSync(chunksDir)
    .filter(d => d.startsWith('chunk_') && fs.statSync(path.join(chunksDir, d)).isDirectory())
    .sort((a, b) => {
      const numA = parseInt(a.split('_')[1]);
      const numB = parseInt(b.split('_')[1]);
      return numA - numB;
    })
    .map(d => ({
      name: d,
      index: parseInt(d.split('_')[1]),
      path: path.join(chunksDir, d)
    }));

  if (chunkDirs.length === 0) {
    throw new Error('No chunk directories found');
  }

  console.log(`Found ${chunkDirs.length} chunks`);

  // ========== 2. 验证并读取分块数据 ==========
  console.log('\n=== Step 2: Validate & Read Chunks ===');

  const chunks = [];
  for (const chunkDir of chunkDirs) {
    const audioPath = path.join(chunkDir.path, 'audio.mp3');
    const slidePath = path.join(chunkDir.path, 'slide.html');

    if (!fs.existsSync(audioPath)) {
      throw new Error(`Audio not found: ${audioPath}`);
    }
    if (!fs.existsSync(slidePath)) {
      throw new Error(`Slide not found: ${slidePath}`);
    }

    const duration = getAudioDuration(audioPath);
    const slideHtml = normalizeSlideHtml(fs.readFileSync(slidePath, 'utf-8').trim());

    chunks.push({
      index: chunkDir.index,
      dir: chunkDir.path,
      audioPath,
      slidePath,
      slideHtml,
      duration
    });

    console.log(`  chunk_${chunkDir.index}: ${duration.toFixed(2)}s`);
  }

  // ========== 3. 合并音频 ==========
  console.log('\n=== Step 3: Combine Audios ===');

  const concatListPath = path.join(outputDir, '_concat_list.txt');
  const concatContent = chunks.map(c => {
    // ffmpeg concat 需要使用正斜杠路径
    const normalizedPath = path.resolve(c.audioPath).replace(/\\/g, '/');
    return `file '${normalizedPath}'`;
  }).join('\n');

  fs.writeFileSync(concatListPath, concatContent);

  const combinedAudioPath = path.join(audioOutputDir, 'narration.mp3');
  try {
    execSync(
      `ffmpeg -y -f concat -safe 0 -i "${concatListPath}" -c copy "${combinedAudioPath}"`,
      { stdio: 'inherit' }
    );
    console.log(`Combined audio: ${combinedAudioPath}`);
  } catch (error) {
    console.error('FFmpeg concat error:', error.message);
    throw error;
  }

  // 获取合并后的总时长
  const totalDuration = getAudioDuration(combinedAudioPath);
  console.log(`Total duration: ${totalDuration.toFixed(2)}s`);

  // ========== 4. 计算累积时间戳 ==========
  console.log('\n=== Step 4: Calculate Timestamps ===');

  let cumulative = 0;
  const timestamps = chunks.map((chunk, idx) => {
    const start = parseFloat(cumulative.toFixed(1));
    cumulative += chunk.duration;
    const end = parseFloat(cumulative.toFixed(1));

    console.log(`  Slide ${idx}: ${start}s - ${end}s (${chunk.duration.toFixed(1)}s)`);

    return { slide: idx, start, end };
  });

  // ========== 5. 提取自定义样式和幻灯片内容 ==========
  console.log('\n=== Step 5: Assemble Presentation ===');

  const customStyles = [];
  const slideSections = [];

  for (const chunk of chunks) {
    let html = chunk.slideHtml;

    // 提取 <style> 块
    const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
    let match;
    while ((match = styleRegex.exec(html)) !== null) {
      customStyles.push(match[1]);
    }

    // 移除 <style> 块后的纯 section 内容
    html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').trim();
    slideSections.push(html);
  }

  // ========== 6. 生成最终演示文稿 ==========
  const presentationHtml = generatePresentation({
    slideSections,
    timestamps,
    totalDuration,
    title,
    customStyles: customStyles.join('\n')
  });

  const presentationPath = path.join(slidesOutputDir, 'presentation.html');
  fs.writeFileSync(presentationPath, presentationHtml);
  console.log(`Presentation: ${presentationPath}`);

  // 清理临时文件
  if (fs.existsSync(concatListPath)) {
    fs.unlinkSync(concatListPath);
  }

  // ========== 完成 ==========
  console.log('\n=== Assembly Complete ===');
  console.log(`  Audio:    ${combinedAudioPath}`);
  console.log(`  Slides:   ${presentationPath}`);
  console.log(`  Duration: ${totalDuration.toFixed(2)}s`);
  console.log(`  Chunks:   ${chunks.length}`);
  console.log(`\nNext step:`);
  console.log(`  node templates/record-video.js ${combinedAudioPath} ${presentationPath} ${outputDir}`);

  return {
    audioPath: combinedAudioPath,
    presentationPath,
    timestamps,
    totalDuration
  };
}

/**
 * 获取音频时长（秒）
 */
function getAudioDuration(audioPath) {
  try {
    const output = execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`,
      { encoding: 'utf-8' }
    );
    return parseFloat(output.trim());
  } catch (error) {
    console.warn('  Could not get audio duration:', audioPath);
    return 0;
  }
}

/**
 * 生成完整的 Reveal.js 演示文稿 HTML
 */
function normalizeSlideHtml(html) {
  let normalized = html;

  for (const [legacyColor, themeColor] of Object.entries(LEGACY_BACKGROUND_COLORS)) {
    const colorPattern = new RegExp(
      `(data-background-color=["'])${escapeRegExp(legacyColor)}(["'])`,
      'gi'
    );
    normalized = normalized.replace(colorPattern, `$1${themeColor}$2`);
  }

  for (const legacyGradient of LEGACY_BACKGROUND_GRADIENTS) {
    const themeGradient = legacyGradient.includes('#4f46e5')
      ? THEME_DEFAULTS.endGradient
      : THEME_DEFAULTS.coverGradient;

    normalized = normalized.replace(
      new RegExp(escapeRegExp(legacyGradient), 'gi'),
      themeGradient
    );
  }

  normalized = normalized.replace(
    /(\.slide-background\.chunk0-cover\s*\{\s*background:\s*)([^;]+)(\s*!important;\s*\})/gi,
    `$1${THEME_DEFAULTS.coverGradient}$3`
  );

  normalized = normalized.replace(
    /(\.slide-background\.chunk9-end\s*\{\s*background:\s*)([^;]+)(\s*!important;\s*\})/gi,
    `$1${THEME_DEFAULTS.endGradient}$3`
  );

  normalized = normalized.replace(/&pen;/gi, '&#9998;');

  return normalized;
}

function generatePresentation(config) {
  const { slideSections, timestamps, totalDuration, title, customStyles } = config;

  const timestampJS = timestamps.map(t =>
    `    { start: ${t.start}, end: ${t.end}, slide: ${t.slide} }`
  ).join(',\n');

  const slidesHtml = slideSections.map((html, i) =>
    `      <!-- Slide ${i} -->\n      ${html}`
  ).join('\n\n');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@4.6.1/dist/reset.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@4.6.1/dist/reveal.css">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700;900&family=Inter:wght@300;400;500;600;700;800;900&display=swap');

    /* ===================================================================
       DESIGN SYSTEM — t2v Presentation Framework v2.0
       =================================================================== */

    :root {
      /* —— Typography —— */
      --font-cn: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
      --font-en: 'Inter', 'SF Pro Display', system-ui, sans-serif;
      --r-main-font: var(--font-cn);
      --r-heading-font: var(--font-cn);
      --r-main-font-size: 28px;
      --r-heading1-size: 2.8em;
      --r-heading2-size: 1.6em;
      --r-heading3-size: 1.2em;

      /* —— Core Palette —— */
      --c-bg-deep: #120e0b;
      --c-bg-primary: #1a1410;
      --c-bg-elevated: #241b15;
      --c-bg-surface: #31241c;

      --c-accent-primary: #d6a46a;     /* Warm Sand */
      --c-accent-secondary: #b97849;   /* Clay */
      --c-accent-tertiary: #8d5635;    /* Walnut */
      --c-accent-warm: #e7bb86;        /* Light Sand */
      --c-accent-emerald: #7fa07a;     /* Moss */
      --c-accent-rose: #c98668;        /* Terracotta */
      --c-accent-cyan: #c7a46d;        /* Antique Gold */

      --c-text-primary: #f7f1ea;
      --c-text-secondary: #c7b29c;
      --c-text-tertiary: #8e7765;
      --c-text-on-accent: #ffffff;

      --c-border: rgba(199, 178, 156, 0.14);
      --c-border-accent: rgba(214, 164, 106, 0.34);

      /* —— Gradients —— */
      --g-accent: linear-gradient(135deg, var(--c-accent-primary), var(--c-accent-secondary));
      --g-surface: linear-gradient(135deg, rgba(214,164,106,0.12) 0%, rgba(140,86,53,0.07) 100%);
      --g-glass: linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%);
      --g-cover: linear-gradient(145deg, #211611 0%, #352117 48%, #5b3925 100%);
      --g-end: linear-gradient(145deg, #2b1b13 0%, #5c3723 52%, #8a5532 100%);

      /* —— Spacing Scale —— */
      --sp-xs: 4px;
      --sp-sm: 8px;
      --sp-md: 16px;
      --sp-lg: 24px;
      --sp-xl: 32px;
      --sp-2xl: 48px;
      --sp-3xl: 64px;

      /* —— Shadows —— */
      --shadow-sm: 0 1px 2px rgba(0,0,0,0.3);
      --shadow-md: 0 4px 16px rgba(0,0,0,0.25);
      --shadow-lg: 0 8px 32px rgba(0,0,0,0.3);
      --shadow-glow: 0 0 40px rgba(245,158,11,0.15);
      --shadow-card: 0 4px 24px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.05);

      /* —— Radii —— */
      --radius-sm: 8px;
      --radius-md: 12px;
      --radius-lg: 16px;
      --radius-xl: 24px;

      /* —— Reveal.js Overrides —— */
      --r-main-color: var(--c-text-primary);
      --r-heading-color: var(--c-text-primary);
      --r-background-color: var(--c-bg-primary);
    }

    html, body {
      width: 100%;
      height: 100%;
      margin: 0;
      background: ${THEME_DEFAULTS.bgDeep};
    }

    body {
      color: var(--c-text-primary);
    }

    /* ===== Global Typography ===== */
    .reveal {
      font-family: var(--font-cn);
    }

    .reveal h1, .reveal h2, .reveal h3, .reveal h4 {
      text-transform: none;
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1.2;
    }

    .reveal h1 {
      font-size: var(--r-heading1-size);
      font-weight: 800;
      letter-spacing: -0.04em;
    }

    .reveal h2 {
      font-size: var(--r-heading2-size);
    }

    .reveal h3 {
      font-size: var(--r-heading3-size);
      font-weight: 600;
    }

    .reveal p {
      line-height: 1.7;
    }

    /* Gradient text utility */
    .text-gradient {
      background: var(--g-accent);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .text-gradient-warm {
      background: linear-gradient(135deg, #e7bb86, #b97849);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    /* Number / English font */
    .font-mono {
      font-family: 'JetBrains Mono', 'SF Mono', 'Fira Code', monospace;
    }

    .font-en {
      font-family: var(--font-en);
    }

    /* ===== Global Section Styles ===== */
    .reveal .slides section {
      text-align: left;
      padding: 56px 72px;
      height: 100%;
      box-sizing: border-box;
    }

    .reveal .slides section.center {
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
    }

    /* ===================================================================
       LAYOUT: Slide Header (with accent line, no emoji)
       =================================================================== */
    .slide-header {
      display: flex;
      align-items: center;
      gap: var(--sp-md);
      margin-bottom: var(--sp-xl);
      padding-bottom: var(--sp-md);
      border-bottom: 2px solid var(--c-border-accent);
    }

    .slide-icon {
      font-size: 1.6em;
      width: 48px;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--g-surface);
      border: 1px solid var(--c-border-accent);
      border-radius: var(--radius-md);
      flex-shrink: 0;
    }

    .slide-header h2 {
      margin: 0;
      font-size: var(--r-heading2-size);
      color: var(--c-text-primary);
      word-wrap: break-word;
      flex: 1;
    }

    /* Minimal header variant (no icon container) */
    .slide-header-minimal {
      margin-bottom: var(--sp-xl);
    }

    .slide-header-minimal h2 {
      margin: 0;
      font-size: var(--r-heading2-size);
      color: var(--c-text-primary);
      position: relative;
      padding-left: var(--sp-lg);
    }

    .slide-header-minimal h2::before {
      content: '';
      position: absolute;
      left: 0;
      top: 4px;
      bottom: 4px;
      width: 4px;
      border-radius: 2px;
      background: var(--g-accent);
    }

    /* Tag / Label style header */
    .slide-tag {
      display: inline-block;
      font-size: 0.65em;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--c-accent-primary);
      background: rgba(245,158,11,0.12);
      padding: 6px 16px;
      border-radius: 100px;
      margin-bottom: var(--sp-md);
      font-family: var(--font-en);
    }

    /* ===== Slide Content Container ===== */
    .slide-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    /* ===================================================================
       LAYOUT: Cover Page
       =================================================================== */
    .cover-content {
      max-width: 900px;
    }

    .cover-content h1 {
      margin-bottom: var(--sp-lg);
      background: linear-gradient(135deg, #fff 0%, rgba(255,255,255,0.7) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .cover-content .subtitle {
      font-size: 1.1em;
      color: var(--c-text-secondary);
      font-weight: 400;
      margin-top: 0;
      line-height: 1.6;
    }

    .cover-content .tagline {
      font-size: 0.7em;
      color: var(--c-text-tertiary);
      margin-top: var(--sp-2xl);
      letter-spacing: 0.05em;
    }

    /* Cover decorative elements */
    .cover-decoration {
      position: absolute;
      width: 300px;
      height: 300px;
      border-radius: 50%;
      filter: blur(100px);
      opacity: 0.3;
      pointer-events: none;
    }

    .cover-decoration.top-right {
      top: -100px;
      right: -50px;
      background: var(--c-accent-primary);
    }

    .cover-decoration.bottom-left {
      bottom: -100px;
      left: -50px;
      background: var(--c-accent-secondary);
    }

    /* ===== End Page ===== */
    .end-content h2 {
      margin-bottom: var(--sp-lg);
      font-size: 2.2em;
    }

    .end-content .subtitle {
      font-size: 1em;
      color: rgba(255,255,255,0.7);
      font-weight: 400;
      margin-top: 0;
    }

    /* ===================================================================
       COMPONENT: Glass Card
       =================================================================== */
    .glass-card {
      background: var(--g-glass);
      border: 1px solid var(--c-border);
      border-radius: var(--radius-lg);
      padding: var(--sp-lg) var(--sp-xl);
      box-shadow: var(--shadow-card);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
    }

    .glass-card-accent {
      background: var(--g-surface);
      border: 1px solid var(--c-border-accent);
      border-radius: var(--radius-lg);
      padding: var(--sp-lg) var(--sp-xl);
      box-shadow: var(--shadow-card), var(--shadow-glow);
    }

    /* ===================================================================
       COMPONENT: Highlight Box (upgraded)
       =================================================================== */
    .highlight-box {
      background: var(--g-surface);
      border: 1px solid var(--c-border-accent);
      padding: var(--sp-xl) var(--sp-xl);
      border-radius: var(--radius-lg);
      backdrop-filter: blur(10px);
      font-size: 1.05em;
      line-height: 1.8;
      color: var(--c-text-primary);
      position: relative;
      overflow: hidden;
    }

    .highlight-box strong {
      color: var(--c-accent-warm);
    }

    .highlight-box::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: var(--g-accent);
    }

    /* Quote style highlight */
    .highlight-quote {
      background: var(--g-glass);
      border: none;
      border-left: 4px solid var(--c-accent-primary);
      padding: var(--sp-xl) var(--sp-xl) var(--sp-xl) var(--sp-2xl);
      border-radius: 0 var(--radius-md) var(--radius-md) 0;
      font-size: 1.15em;
      font-style: italic;
      color: var(--c-text-secondary);
      line-height: 1.8;
      position: relative;
    }

    .highlight-quote::before {
      content: '\\201C';
      position: absolute;
      top: 12px;
      left: 16px;
      font-size: 2em;
      color: var(--c-accent-primary);
      font-style: normal;
      line-height: 1;
      opacity: 0.5;
    }

    /* ===================================================================
       COMPONENT: Feature List (upgraded)
       =================================================================== */
    .feature-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }

    .feature-list li {
      position: relative;
      padding: 12px 0 12px 32px;
      font-size: 0.95em;
      line-height: 1.7;
      color: var(--c-text-primary);
      border-bottom: 1px solid rgba(255,255,255,0.04);
      word-wrap: break-word;
    }

    .feature-list li:last-child { border-bottom: none; }

    .feature-list li::before {
      content: '';
      position: absolute;
      left: 6px;
      top: 50%;
      transform: translateY(-50%);
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--c-accent-primary);
    }

    .feature-list li strong {
      color: var(--c-accent-warm);
      font-weight: 600;
    }

    /* Numbered list variant */
    .numbered-list {
      list-style: none;
      padding: 0;
      margin: 0;
      counter-reset: item;
    }

    .numbered-list li {
      counter-increment: item;
      position: relative;
      padding: 14px 0 14px 52px;
      font-size: 0.95em;
      line-height: 1.6;
      color: var(--c-text-secondary);
      border-bottom: 1px solid rgba(255,255,255,0.04);
    }

    .numbered-list li:last-child { border-bottom: none; }

    .numbered-list li::before {
      content: counter(item, decimal-leading-zero);
      position: absolute;
      left: 0;
      top: 14px;
      font-family: var(--font-en);
      font-size: 0.85em;
      font-weight: 700;
      color: var(--c-accent-primary);
      opacity: 0.7;
    }

    /* ===================================================================
       COMPONENT: Card Grid (upgraded)
       =================================================================== */
    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--sp-md);
      margin-top: var(--sp-md);
    }

    .card {
      background: var(--g-glass);
      border: 1px solid var(--c-border);
      border-radius: var(--radius-lg);
      padding: var(--sp-lg);
      text-align: left;
      transition: border-color 0.3s ease, box-shadow 0.3s ease;
      position: relative;
      overflow: hidden;
    }

    .card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      background: var(--g-accent);
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .card:hover {
      border-color: var(--c-border-accent);
      box-shadow: var(--shadow-glow);
    }

    .card:hover::before {
      opacity: 1;
    }

    .card-icon {
      width: 44px;
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(214,164,106,0.12);
      border-radius: var(--radius-md);
      margin-bottom: var(--sp-md);
      font-size: 1.3em;
      color: var(--c-accent-primary);
    }

    .card h4 {
      margin: 0 0 var(--sp-sm) 0;
      color: var(--c-text-primary);
      font-size: 1em;
      font-weight: 600;
    }

    .card p {
      margin: 0;
      color: var(--c-text-tertiary);
      font-size: 0.8em;
      line-height: 1.6;
    }

    /* Card with colored accent */
    .card[data-accent="emerald"] .card-icon { background: rgba(16,185,129,0.1); color: var(--c-accent-emerald); }
    .card[data-accent="emerald"]::before { background: linear-gradient(90deg, var(--c-accent-emerald), #34d399); }
    .card[data-accent="amber"] .card-icon { background: rgba(245,158,11,0.1); color: var(--c-accent-warm); }
    .card[data-accent="amber"]::before { background: linear-gradient(90deg, var(--c-accent-warm), #fbbf24); }
    .card[data-accent="rose"] .card-icon { background: rgba(244,63,94,0.1); color: var(--c-accent-rose); }
    .card[data-accent="rose"]::before { background: linear-gradient(90deg, var(--c-accent-rose), #fb7185); }
    .card[data-accent="cyan"] .card-icon { background: rgba(199,164,109,0.14); color: var(--c-accent-cyan); }
    .card[data-accent="cyan"]::before { background: linear-gradient(90deg, var(--c-accent-cyan), #e7bb86); }

    /* ===================================================================
       COMPONENT: Steps / Flow (upgraded)
       =================================================================== */
    .steps-flow {
      display: flex;
      align-items: stretch;
      justify-content: center;
      gap: var(--sp-sm);
      margin-top: var(--sp-lg);
    }

    .step-item {
      text-align: center;
      flex: 1;
      background: var(--g-glass);
      border: 1px solid var(--c-border);
      border-radius: var(--radius-lg);
      padding: var(--sp-lg) var(--sp-md);
      position: relative;
    }

    .step-num {
      font-family: var(--font-en);
      font-size: 0.7em;
      font-weight: 700;
      color: var(--c-accent-primary);
      margin-bottom: var(--sp-sm);
      letter-spacing: 0.05em;
    }

    .step-icon {
      font-size: 1.4em;
      margin-bottom: var(--sp-sm);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      margin-left: auto;
      margin-right: auto;
      background: rgba(214,164,106,0.12);
      border-radius: var(--radius-md);
    }

    .step-title {
      font-size: 0.85em;
      color: var(--c-text-primary);
      font-weight: 500;
    }

    .step-desc {
      font-size: 0.7em;
      color: var(--c-text-tertiary);
      margin-top: var(--sp-xs);
      line-height: 1.5;
    }

    .step-arrow {
      display: flex;
      align-items: center;
      font-size: 1.1em;
      color: var(--c-accent-primary);
      opacity: 0.5;
      flex-shrink: 0;
    }

    /* Vertical steps variant */
    .steps-vertical {
      display: flex;
      flex-direction: column;
      gap: 0;
      position: relative;
      padding-left: 32px;
    }

    .steps-vertical::before {
      content: '';
      position: absolute;
      left: 15px;
      top: 20px;
      bottom: 20px;
      width: 2px;
      background: linear-gradient(to bottom, var(--c-accent-primary), var(--c-accent-secondary));
      opacity: 0.3;
    }

    .step-v-item {
      position: relative;
      padding: var(--sp-md) 0 var(--sp-md) var(--sp-xl);
    }

    .step-v-item::before {
      content: '';
      position: absolute;
      left: -24px;
      top: 24px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--c-accent-primary);
      border: 2px solid var(--c-bg-primary);
      box-shadow: 0 0 0 3px rgba(214,164,106,0.24);
    }

    .step-v-item h4 {
      margin: 0 0 4px 0;
      color: var(--c-text-primary);
      font-size: 0.95em;
      font-weight: 600;
    }

    .step-v-item p {
      margin: 0;
      color: var(--c-text-tertiary);
      font-size: 0.8em;
      line-height: 1.5;
    }

    /* ===================================================================
       COMPONENT: Compare Layout (upgraded)
       =================================================================== */
    .compare-container {
      display: flex;
      align-items: stretch;
      gap: var(--sp-md);
      margin-top: var(--sp-md);
    }

    .compare-before, .compare-after {
      flex: 1;
      background: var(--g-glass);
      border: 1px solid var(--c-border);
      border-radius: var(--radius-lg);
      padding: var(--sp-lg);
    }

    .compare-before {
      border-top: 3px solid var(--c-accent-rose);
    }

    .compare-after {
      border-top: 3px solid var(--c-accent-emerald);
    }

    .compare-before h4 {
      color: var(--c-accent-rose);
      margin: 0 0 var(--sp-md) 0;
      font-size: 0.9em;
      font-weight: 600;
    }

    .compare-after h4 {
      color: var(--c-accent-emerald);
      margin: 0 0 var(--sp-md) 0;
      font-size: 0.9em;
      font-weight: 600;
    }

    .compare-vs {
      display: flex;
      align-items: center;
      font-size: 0.9em;
      font-weight: 700;
      color: var(--c-text-tertiary);
      font-family: var(--font-en);
    }

    /* ===================================================================
       COMPONENT: Stats (upgraded)
       =================================================================== */
    .stats-row {
      display: flex;
      justify-content: center;
      gap: var(--sp-2xl);
      margin-top: var(--sp-lg);
    }

    .stat-item {
      text-align: center;
      padding: var(--sp-lg);
    }

    .stat-num {
      font-family: var(--font-en);
      font-size: 2.8em;
      font-weight: 800;
      background: var(--g-accent);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      line-height: 1;
    }

    .stat-label {
      font-size: 0.8em;
      color: var(--c-text-tertiary);
      margin-top: var(--sp-sm);
      font-weight: 500;
    }

    .stat-unit {
      font-size: 0.5em;
      font-weight: 400;
      opacity: 0.7;
    }

    /* ===================================================================
       COMPONENT: Split Layout (text + visual)
       =================================================================== */
    .split-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--sp-2xl);
      align-items: center;
      height: 100%;
    }

    .split-layout .split-text {
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .split-layout .split-visual {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* 60/40 variant */
    .split-layout-wide {
      display: grid;
      grid-template-columns: 3fr 2fr;
      gap: var(--sp-2xl);
      align-items: center;
      height: 100%;
    }

    /* ===================================================================
       COMPONENT: Data Visualization
       =================================================================== */
    /* Progress bars */
    .progress-list {
      display: flex;
      flex-direction: column;
      gap: var(--sp-md);
    }

    .progress-item {
      display: flex;
      flex-direction: column;
      gap: var(--sp-xs);
    }

    .progress-item .progress-label {
      display: flex;
      justify-content: space-between;
      font-size: 0.85em;
      color: var(--c-text-secondary);
    }

    .progress-item .progress-label span:last-child {
      font-family: var(--font-en);
      font-weight: 600;
      color: var(--c-accent-primary);
    }

    .progress-track {
      height: 8px;
      background: rgba(255,255,255,0.06);
      border-radius: 4px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: 4px;
      background: var(--g-accent);
      transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .progress-fill[data-color="emerald"] { background: linear-gradient(90deg, #059669, #10b981); }
    .progress-fill[data-color="amber"] { background: linear-gradient(90deg, #d97706, #f59e0b); }
    .progress-fill[data-color="rose"] { background: linear-gradient(90deg, #e11d48, #f43f5e); }
    .progress-fill[data-color="cyan"] { background: linear-gradient(90deg, #0891b2, #06b6d4); }

    /* ===================================================================
       COMPONENT: Architecture / Diagram
       =================================================================== */
    .arch-flow {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--sp-xs);
    }

    .arch-node {
      background: var(--g-glass);
      border: 1px solid var(--c-border);
      border-radius: var(--radius-md);
      padding: var(--sp-md) var(--sp-lg);
      text-align: center;
      min-width: 120px;
    }

    .arch-node.accent {
      background: var(--g-surface);
      border-color: var(--c-border-accent);
      box-shadow: var(--shadow-glow);
    }

    .arch-node h5 {
      margin: 0 0 4px 0;
      font-size: 0.85em;
      color: var(--c-text-primary);
      font-weight: 600;
    }

    .arch-node p {
      margin: 0;
      font-size: 0.7em;
      color: var(--c-text-tertiary);
    }

    .arch-arrow {
      color: var(--c-accent-primary);
      font-size: 1.2em;
      opacity: 0.4;
      flex-shrink: 0;
    }

    /* ===================================================================
       COMPONENT: Timeline
       =================================================================== */
    .timeline {
      display: flex;
      align-items: flex-start;
      gap: 0;
      position: relative;
      padding-top: var(--sp-lg);
    }

    .timeline::before {
      content: '';
      position: absolute;
      top: var(--sp-lg);
      left: 40px;
      right: 40px;
      height: 2px;
      background: linear-gradient(90deg, var(--c-accent-primary), var(--c-accent-secondary), var(--c-accent-tertiary));
      opacity: 0.3;
    }

    .timeline-item {
      flex: 1;
      text-align: center;
      position: relative;
      padding-top: var(--sp-xl);
    }

    .timeline-item::before {
      content: '';
      position: absolute;
      top: -4px;
      left: 50%;
      transform: translateX(-50%);
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--c-accent-primary);
      box-shadow: 0 0 0 4px var(--c-bg-primary), 0 0 0 6px rgba(214,164,106,0.28);
    }

    .timeline-item h5 {
      margin: 0 0 4px 0;
      font-family: var(--font-en);
      font-size: 0.8em;
      color: var(--c-accent-primary);
      font-weight: 700;
    }

    .timeline-item p {
      margin: 0;
      font-size: 0.75em;
      color: var(--c-text-tertiary);
      line-height: 1.5;
    }

    /* ===================================================================
       COMPONENT: Metric Dashboard
       =================================================================== */
    .metric-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: var(--sp-md);
    }

    .metric-card {
      background: var(--g-glass);
      border: 1px solid var(--c-border);
      border-radius: var(--radius-lg);
      padding: var(--sp-lg);
      display: flex;
      flex-direction: column;
      gap: var(--sp-sm);
    }

    .metric-card .metric-label {
      font-size: 0.75em;
      color: var(--c-text-tertiary);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      font-family: var(--font-en);
      font-weight: 600;
    }

    .metric-card .metric-value {
      font-family: var(--font-en);
      font-size: 2em;
      font-weight: 800;
      color: var(--c-text-primary);
      line-height: 1;
    }

    .metric-card .metric-change {
      font-family: var(--font-en);
      font-size: 0.75em;
      font-weight: 600;
    }

    .metric-card .metric-change.up { color: var(--c-accent-emerald); }
    .metric-card .metric-change.down { color: var(--c-accent-rose); }

    /* ===================================================================
       COMPONENT: Code Block
       =================================================================== */
    .code-block {
      background: rgba(0,0,0,0.4);
      border: 1px solid var(--c-border);
      border-radius: var(--radius-md);
      padding: var(--sp-lg);
      font-family: 'JetBrains Mono', 'SF Mono', 'Fira Code', monospace;
      font-size: 0.75em;
      line-height: 1.7;
      color: var(--c-text-secondary);
      overflow-x: auto;
    }

    .code-block .keyword { color: #c792ea; }
    .code-block .string { color: #c3e88d; }
    .code-block .comment { color: #546e7a; font-style: italic; }
    .code-block .function { color: #82aaff; }
    .code-block .number { color: #f78c6c; }

    /* ===================================================================
       DECORATIVE: Background Elements
       =================================================================== */
    .bg-dots {
      background-image: radial-gradient(circle, rgba(255,255,255,0.03) 1px, transparent 1px);
      background-size: 32px 32px;
    }

    .bg-grid {
      background-image:
        linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px);
      background-size: 48px 48px;
    }

    /* Floating gradient orbs */
    .orb {
      position: absolute;
      border-radius: 50%;
      filter: blur(80px);
      opacity: 0.15;
      pointer-events: none;
    }

    .orb-amber { background: var(--c-accent-primary); }
    .orb-orange { background: var(--c-accent-secondary); }
    .orb-coral { background: var(--c-accent-tertiary); }
    .orb-emerald { background: var(--c-accent-emerald); }

    /* Subtle line decorations */
    .deco-line {
      position: absolute;
      background: var(--g-accent);
      opacity: 0.1;
    }

    .deco-line.horizontal {
      height: 1px;
      left: 0;
      right: 0;
    }

    .deco-line.vertical {
      width: 1px;
      top: 0;
      bottom: 0;
    }

    /* ===================================================================
       ANIMATIONS (refined)
       =================================================================== */
    .fade-in {
      animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      opacity: 0;
    }

    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(16px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .fade-in-left {
      animation: fadeInLeft 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      opacity: 0;
    }

    @keyframes fadeInLeft {
      from { opacity: 0; transform: translateX(-20px); }
      to { opacity: 1; transform: translateX(0); }
    }

    .scale-in {
      animation: scaleIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      opacity: 0;
    }

    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.92); }
      to { opacity: 1; transform: scale(1); }
    }

    /* Subtle pulse glow */
    .pulse-glow {
      animation: pulseGlow 3s ease-in-out infinite;
    }

    @keyframes pulseGlow {
      0%, 100% { box-shadow: 0 0 20px rgba(214,164,106,0.10); }
      50% { box-shadow: 0 0 40px rgba(185,120,73,0.22); }
    }

    /* ===== Progress Bar (bottom) ===== */
    .progress-bar {
      position: fixed;
      bottom: 0;
      left: 0;
      height: 3px;
      background: var(--g-accent);
      z-index: 100;
      transition: width 0.1s linear;
    }

    /* ===== Per-chunk Custom Styles ===== */
    ${customStyles}
  </style>
</head>
<body>
  <div class="reveal">
    <div class="slides">
${slidesHtml}
    </div>
  </div>

  <div class="progress-bar" id="progressBar"></div>

  <script src="https://cdn.jsdelivr.net/npm/reveal.js@4.6.1/dist/reveal.js"></script>
  <script>
    const VIDEO_DURATION = ${totalDuration.toFixed(2)};

    window.slideTimestamps = [
${timestampJS}
    ];

    const timestamps = window.slideTimestamps;
    let currentSlideIndex = 0;
    const progressBar = document.getElementById('progressBar');

    function goToSlide(index) {
      if (index !== currentSlideIndex && index >= 0) {
        currentSlideIndex = index;
        Reveal.slide(index);
      }
    }

    function updateProgress(currentTime) {
      const progress = Math.min((currentTime / VIDEO_DURATION) * 100, 100);
      progressBar.style.width = progress + '%';
    }

    window.prepareRecording = function(callback) {
      currentSlideIndex = 0;
      Reveal.slide(0);
      setTimeout(function() {
        if (typeof callback === 'function') callback();
      }, 200);
    };

    window.stopRecording = function() {};

    Reveal.initialize({
      hash: false,
      controls: false,
      progress: false,
      center: true,
      autoSlide: 0,
      transition: 'fade',
      width: 1920,
      height: 1080,
      margin: 0.04,
      minScale: 0.2,
      maxScale: 1.0
    });
  </script>
</body>
</html>`;
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// CLI 入口
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.log('Usage: node assemble.js <output-dir> [title]');
    console.log('');
    console.log('Prerequisites:');
    console.log('  <output-dir>/chunks/chunk_0/audio.mp3   - Chunk audio');
    console.log('  <output-dir>/chunks/chunk_0/slide.html  - Chunk slide HTML');
    console.log('  <output-dir>/chunks/chunk_1/...');
    console.log('');
    console.log('Output:');
    console.log('  <output-dir>/audio/narration.mp3        - Combined audio');
    console.log('  <output-dir>/slides/presentation.html   - Combined presentation');
    process.exit(1);
  }

  const [outputDir, title] = args;

  assemble({
    outputDir,
    title: title || 'Presentation'
  }).then(result => {
    console.log('\nDone!');
  }).catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
}

module.exports = { assemble };
