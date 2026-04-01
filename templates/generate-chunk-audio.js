const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DEFAULT_VOICE = 'zh-CN-XiaoxiaoNeural';
const DEFAULT_PREVIEW_FILTER = 'zh-CN';
const MAX_PREVIEW_COUNT = 20;

const VOICE_ALIASES = Object.freeze({
  xiaoxiao: 'zh-CN-XiaoxiaoNeural',
  xiaoyi: 'zh-CN-XiaoyiNeural',
  yunjian: 'zh-CN-YunjianNeural',
  yunxi: 'zh-CN-YunxiNeural',
  yunxia: 'zh-CN-YunxiaNeural',
  yunyang: 'zh-CN-YunyangNeural',
  xiaobei: 'zh-CN-liaoning-XiaobeiNeural',
  xiaoni: 'zh-CN-shaanxi-XiaoniNeural',
  hsiaochen: 'zh-TW-HsiaoChenNeural',
  hsiaoyu: 'zh-TW-HsiaoYuNeural',
  yunjhe: 'zh-TW-YunJheNeural',
  hiugaai: 'zh-HK-HiuGaaiNeural',
  hiumaan: 'zh-HK-HiuMaanNeural',
  wanlung: 'zh-HK-WanLungNeural',
  '\u6653\u6653': 'zh-CN-XiaoxiaoNeural',
  '\u6653\u4f0a': 'zh-CN-XiaoyiNeural',
  '\u5c0f\u827a': 'zh-CN-XiaoyiNeural',
  '\u4e91\u5065': 'zh-CN-YunjianNeural',
  '\u4e91\u5e0c': 'zh-CN-YunxiNeural',
  '\u4e91\u590f': 'zh-CN-YunxiaNeural',
  '\u4e91\u626c': 'zh-CN-YunyangNeural',
  '\u5c0f\u5317': 'zh-CN-liaoning-XiaobeiNeural',
  '\u5c0f\u59ae': 'zh-CN-shaanxi-XiaoniNeural',
  '\u53f0\u6e7e\u5c0f\u9648': 'zh-TW-HsiaoChenNeural',
  '\u53f0\u6e7e\u5c0f\u96e8': 'zh-TW-HsiaoYuNeural',
  '\u53f0\u6e7e\u4e91\u54f2': 'zh-TW-YunJheNeural',
  '\u9999\u6e2f\u60e0\u4f73': 'zh-HK-HiuGaaiNeural',
  '\u9999\u6e2f\u60e0\u96ef': 'zh-HK-HiuMaanNeural',
  '\u9999\u6e2f\u4e91\u9f99': 'zh-HK-WanLungNeural',
  '\u6e29\u67d4\u5973\u58f0': 'zh-CN-XiaoxiaoNeural',
  '\u6d3b\u529b\u5973\u58f0': 'zh-CN-XiaoyiNeural',
  '\u6210\u719f\u7537\u58f0': 'zh-CN-YunjianNeural',
  '\u4e13\u4e1a\u7537\u58f0': 'zh-CN-YunxiNeural',
  '\u5361\u901a\u7537\u58f0': 'zh-CN-YunxiaNeural',
  '\u65b0\u95fb\u7537\u58f0': 'zh-CN-YunyangNeural'
});

const CURATED_VOICES = Object.freeze([
  {
    alias: '\u6653\u6653',
    short: 'xiaoxiao',
    voice: 'zh-CN-XiaoxiaoNeural',
    locale: '\u666e\u901a\u8bdd',
    gender: '\u5973',
    style: '\u6e29\u67d4\u77e5\u6027'
  },
  {
    alias: '\u6653\u4f0a',
    short: 'xiaoyi',
    voice: 'zh-CN-XiaoyiNeural',
    locale: '\u666e\u901a\u8bdd',
    gender: '\u5973',
    style: '\u5e74\u8f7b\u6d3b\u529b'
  },
  {
    alias: '\u4e91\u5065',
    short: 'yunjian',
    voice: 'zh-CN-YunjianNeural',
    locale: '\u666e\u901a\u8bdd',
    gender: '\u7537',
    style: '\u6210\u719f\u7a33\u91cd'
  },
  {
    alias: '\u4e91\u5e0c',
    short: 'yunxi',
    voice: 'zh-CN-YunxiNeural',
    locale: '\u666e\u901a\u8bdd',
    gender: '\u7537',
    style: '\u4e13\u4e1a\u660e\u4eae'
  },
  {
    alias: '\u4e91\u590f',
    short: 'yunxia',
    voice: 'zh-CN-YunxiaNeural',
    locale: '\u666e\u901a\u8bdd',
    gender: '\u7537',
    style: '\u5361\u901a\u8f7b\u5feb'
  },
  {
    alias: '\u4e91\u626c',
    short: 'yunyang',
    voice: 'zh-CN-YunyangNeural',
    locale: '\u666e\u901a\u8bdd',
    gender: '\u7537',
    style: '\u65b0\u95fb\u64ad\u62a5'
  },
  {
    alias: '\u5c0f\u5317',
    short: 'xiaobei',
    voice: 'zh-CN-liaoning-XiaobeiNeural',
    locale: '\u8fbd\u5b81\u8bdd',
    gender: '\u5973',
    style: '\u65b9\u8a00\u5e7d\u9ed8'
  },
  {
    alias: '\u5c0f\u59ae',
    short: 'xiaoni',
    voice: 'zh-CN-shaanxi-XiaoniNeural',
    locale: '\u9655\u897f\u8bdd',
    gender: '\u5973',
    style: '\u65b9\u8a00\u660e\u5feb'
  },
  {
    alias: '\u53f0\u6e7e\u5c0f\u9648',
    short: 'hsiaochen',
    voice: 'zh-TW-HsiaoChenNeural',
    locale: '\u7e41\u4e2d',
    gender: '\u5973',
    style: '\u81ea\u7136\u6e29\u548c'
  },
  {
    alias: '\u53f0\u6e7e\u5c0f\u96e8',
    short: 'hsiaoyu',
    voice: 'zh-TW-HsiaoYuNeural',
    locale: '\u7e41\u4e2d',
    gender: '\u5973',
    style: '\u8f7b\u5feb\u5e74\u8f7b'
  },
  {
    alias: '\u53f0\u6e7e\u4e91\u54f2',
    short: 'yunjhe',
    voice: 'zh-TW-YunJheNeural',
    locale: '\u7e41\u4e2d',
    gender: '\u7537',
    style: '\u81ea\u7136\u7a33\u91cd'
  },
  {
    alias: '\u9999\u6e2f\u60e0\u4f73',
    short: 'hiugaai',
    voice: 'zh-HK-HiuGaaiNeural',
    locale: '\u7ca4\u8bed',
    gender: '\u5973',
    style: '\u660e\u4eae\u53cb\u597d'
  },
  {
    alias: '\u9999\u6e2f\u60e0\u96ef',
    short: 'hiumaan',
    voice: 'zh-HK-HiuMaanNeural',
    locale: '\u7ca4\u8bed',
    gender: '\u5973',
    style: '\u81ea\u7136\u4eb2\u548c'
  },
  {
    alias: '\u9999\u6e2f\u4e91\u9f99',
    short: 'wanlung',
    voice: 'zh-HK-WanLungNeural',
    locale: '\u7ca4\u8bed',
    gender: '\u7537',
    style: '\u7a33\u5065\u6b63\u5f0f'
  }
]);

async function generateChunkAudio(config) {
  const {
    inputFile,
    outputDir,
    voice = DEFAULT_VOICE
  } = config;

  ensureDir(outputDir);

  const text = readInputText(inputFile);
  if (!text) {
    throw new Error('Input text is empty');
  }

  const resolvedVoice = resolveVoice(voice);
  const audioPath = path.join(outputDir, 'audio.mp3');
  const vttPath = path.join(outputDir, 'audio.vtt');
  const tempTextFile = path.join(outputDir, '_temp_text.txt');
  fs.writeFileSync(tempTextFile, text, 'utf-8');

  console.log(`  Voice input: ${voice}`);
  console.log(`  Voice resolved: ${resolvedVoice}`);
  console.log(`  Text length: ${text.length} chars`);
  console.log(`  Output: ${outputDir}`);
  console.log('  Generating...');

  try {
    execSync(
      `edge-tts --voice "${resolvedVoice}" --file "${tempTextFile}" --write-media "${audioPath}" --write-subtitles "${vttPath}"`,
      { stdio: 'pipe' }
    );

    safeUnlink(tempTextFile);
    const duration = getAudioDuration(audioPath);
    console.log(`  Audio generated: ${duration.toFixed(2)}s`);

    return {
      audioPath,
      vttPath,
      duration,
      voice: resolvedVoice
    };
  } catch (error) {
    safeUnlink(tempTextFile);
    console.error('  Error generating audio:', error.message);
    throw error;
  }
}

async function previewVoices(config) {
  const {
    filter = DEFAULT_PREVIEW_FILTER,
    text,
    outputDir = path.join('output', 'voice-previews', makePreviewFolderName(filter))
  } = config;

  const previewText = (text || '').trim();
  if (!previewText) {
    throw new Error('Preview text is empty');
  }

  const voices = filterVoices(getAvailableVoices(), filter);
  if (voices.length === 0) {
    throw new Error(`No voices matched filter: ${filter}`);
  }
  if (voices.length > MAX_PREVIEW_COUNT) {
    throw new Error(
      `Matched ${voices.length} voices. Narrow the filter to ${MAX_PREVIEW_COUNT} or fewer voices.`
    );
  }

  ensureDir(outputDir);
  const manifest = [];

  console.log(`Preview voices: ${voices.length}`);
  console.log(`Preview filter: ${filter}`);
  console.log(`Preview output: ${outputDir}`);

  for (const [index, voiceRow] of voices.entries()) {
    const alias = getAliasForVoice(voiceRow.name);
    const dirName = `${String(index + 1).padStart(2, '0')}_${sanitizeFileName(alias ? alias.short : voiceRow.name)}`;
    const sampleDir = path.join(outputDir, dirName);

    console.log(`\n[${index + 1}/${voices.length}] ${voiceRow.name}`);
    const result = await generateChunkAudio({
      inputFile: previewText,
      outputDir: sampleDir,
      voice: voiceRow.name
    });

    manifest.push({
      index: index + 1,
      alias: alias ? alias.alias : '',
      short: alias ? alias.short : '',
      voice: voiceRow.name,
      gender: voiceRow.gender,
      categories: voiceRow.categories,
      personalities: voiceRow.personalities,
      duration: result.duration.toFixed(2),
      audioFile: path.relative(outputDir, result.audioPath).replace(/\\/g, '/'),
      subtitleFile: path.relative(outputDir, result.vttPath).replace(/\\/g, '/')
    });
  }

  const indexPath = path.join(outputDir, 'preview-index.md');
  fs.writeFileSync(indexPath, buildPreviewIndex({ filter, text: previewText, manifest }), 'utf-8');
  console.log(`\nPreview index: ${indexPath}`);

  return {
    outputDir,
    indexPath,
    count: manifest.length
  };
}

function readInputText(inputFile) {
  if (fs.existsSync(inputFile)) {
    return fs.readFileSync(inputFile, 'utf-8').trim();
  }
  return inputFile.trim();
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function safeUnlink(filePath) {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

function resolveVoice(inputVoice) {
  const voice = (inputVoice || DEFAULT_VOICE).trim();
  const aliasKey = normalizeAliasKey(voice);
  return VOICE_ALIASES[aliasKey] || voice;
}

function getAudioDuration(audioPath) {
  try {
    const output = execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`,
      { encoding: 'utf-8' }
    );
    return parseFloat(output.trim());
  } catch (error) {
    console.warn('  Could not get audio duration via ffprobe');
    return 0;
  }
}

function normalizeAliasKey(value) {
  return value.trim().toLowerCase().replace(/_/g, '-');
}

function listAliases() {
  console.log('Chinese aliases:');
  for (const item of CURATED_VOICES) {
    console.log(
      `  ${item.alias} / ${item.short} -> ${item.voice}  (${item.locale} ${item.gender} voice, ${item.style})`
    );
  }
}

function listVoices(filter = '') {
  const rows = filterVoices(getAvailableVoices(), filter);
  if (rows.length === 0) {
    console.log(`No voices matched filter: ${filter}`);
    return;
  }

  console.log(`Available Edge TTS voices: ${rows.length}`);
  for (const row of rows) {
    const alias = getAliasForVoice(row.name);
    const aliasLabel = alias ? ` | alias: ${alias.alias}/${alias.short}` : '';
    console.log(
      `  ${row.name} | ${row.gender} | ${row.categories} | ${row.personalities}${aliasLabel}`
    );
  }
}

function filterVoices(rows, filter = '') {
  const normalizedFilter = filter.trim().toLowerCase();
  if (!normalizedFilter) {
    return rows;
  }
  return rows.filter(row =>
    Object.values(row).some(value => String(value).toLowerCase().includes(normalizedFilter))
  );
}

function getAliasForVoice(voiceName) {
  return CURATED_VOICES.find(item => item.voice === voiceName) || null;
}

function getAvailableVoices() {
  const output = execSync('edge-tts --list-voices', { encoding: 'utf-8' });
  const lines = output.split(/\r?\n/).map(line => line.replace(/\s+$/, ''));
  const headerLine = lines.find(line => line.startsWith('Name'));
  const dataLines = lines.filter(line => line && !line.startsWith('Name') && !line.startsWith('---'));

  return dataLines
    .map(line => parseVoiceRow(line, headerLine))
    .filter(Boolean);
}

function parseVoiceRow(line, headerLine) {
  if (!headerLine) {
    return null;
  }

  const genderStart = headerLine.indexOf('Gender');
  const categoriesStart = headerLine.indexOf('ContentCategories');
  const personalitiesStart = headerLine.indexOf('VoicePersonalities');

  if (genderStart === -1 || categoriesStart === -1 || personalitiesStart === -1) {
    return null;
  }

  return {
    name: line.slice(0, genderStart).trim(),
    gender: line.slice(genderStart, categoriesStart).trim(),
    categories: line.slice(categoriesStart, personalitiesStart).trim(),
    personalities: line.slice(personalitiesStart).trim()
  };
}

function sanitizeFileName(value) {
  return value
    .replace(/[<>:"/\\|?*\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function makePreviewFolderName(filter) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `${sanitizeFileName(filter || DEFAULT_PREVIEW_FILTER)}-${stamp}`;
}

function buildPreviewIndex(config) {
  const rows = config.manifest.map(item =>
    `| ${item.index} | ${item.alias || '-'} | ${item.short || '-'} | ${item.voice} | ${item.gender} | ${item.categories} | ${item.personalities} | ${item.duration}s | [audio](${item.audioFile}) | [vtt](${item.subtitleFile}) |`
  ).join('\n');

  return `# Voice Preview Index

Filter: \`${config.filter}\`

Preview text:

> ${config.text.replace(/\r?\n/g, ' ')}

| # | Alias | Short | Voice | Gender | Categories | Personalities | Duration | Audio | Subtitle |
|---|---|---|---|---|---|---|---:|---|---|
${rows}
`;
}

function printUsage() {
  console.log('Usage:');
  console.log('  node generate-chunk-audio.js <input-file-or-text> <output-dir> [voice-or-alias]');
  console.log('  node generate-chunk-audio.js --list-voices [filter]');
  console.log('  node generate-chunk-audio.js --list-aliases');
  console.log('  node generate-chunk-audio.js --preview-voices [filter] <text> [output-dir]');
  console.log('');
  console.log('Examples:');
  console.log('  node generate-chunk-audio.js output/chunks/chunk_0/narration.txt output/chunks/chunk_0');
  console.log('  node generate-chunk-audio.js output/chunks/chunk_0/narration.txt output/chunks/chunk_0 zh-CN-YunxiNeural');
  console.log('  node generate-chunk-audio.js output/chunks/chunk_0/narration.txt output/chunks/chunk_0 \\u4e91\\u5e0c');
  console.log('  node generate-chunk-audio.js --list-voices zh-CN');
  console.log('  node generate-chunk-audio.js --list-aliases');
  console.log('  node generate-chunk-audio.js --preview-voices zh-CN "\\u8fd9\\u662f\\u4e00\\u6bb5\\u8bd5\\u542c\\u6587\\u6848" output/voice-previews/zh-cn');
  console.log('  node generate-chunk-audio.js --preview-voices "\\u8fd9\\u662f\\u4e00\\u6bb5\\u8bd5\\u542c\\u6587\\u6848"');
  console.log('');
  console.log(`Default voice: ${DEFAULT_VOICE}`);
  console.log(`Default preview filter: ${DEFAULT_PREVIEW_FILTER}`);
}

if (require.main === module) {
  const args = process.argv.slice(2);

  if (args[0] === '--list-voices') {
    listVoices(args[1] || '');
    process.exit(0);
  }

  if (args[0] === '--list-aliases') {
    listAliases();
    process.exit(0);
  }

  if (args[0] === '--preview-voices') {
    const previewArgs = args.slice(1);
    if (previewArgs.length === 0) {
      printUsage();
      process.exit(1);
    }

    let filter = DEFAULT_PREVIEW_FILTER;
    let text = '';
    let outputDir;

    if (previewArgs.length === 1) {
      [text] = previewArgs;
    } else {
      [filter, text, outputDir] = previewArgs;
    }

    previewVoices({ filter, text, outputDir }).then(result => {
      console.log(`\nDone! Previewed ${result.count} voices.`);
      console.log(`Index: ${result.indexPath}`);
    }).catch(err => {
      console.error('Error:', err.message || err);
      process.exit(1);
    });
    return;
  }

  if (args.length < 2) {
    printUsage();
    process.exit(1);
  }

  const [inputFile, outputDir, voice] = args;
  generateChunkAudio({
    inputFile,
    outputDir,
    voice: voice || DEFAULT_VOICE
  }).then(result => {
    console.log(`\nDone! Duration: ${result.duration.toFixed(2)}s`);
  }).catch(err => {
    console.error('Error:', err.message || err);
    process.exit(1);
  });
}

module.exports = {
  CURATED_VOICES,
  DEFAULT_PREVIEW_FILTER,
  DEFAULT_VOICE,
  VOICE_ALIASES,
  buildPreviewIndex,
  filterVoices,
  generateChunkAudio,
  getAliasForVoice,
  getAudioDuration,
  getAvailableVoices,
  listAliases,
  listVoices,
  previewVoices,
  resolveVoice
};
