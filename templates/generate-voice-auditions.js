const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const {
  getAliasForVoice,
  getAvailableVoices
} = require('./generate-chunk-audio');

const DEFAULT_FILTER = 'zh-';
const DEFAULT_OUTPUT_DIR = path.join('output', 'voice-auditions', 'zh-all');
const DEFAULT_SAMPLE_TEXT =
  '你好，欢迎试听这段语音示例。这里会有短停顿，也会有稍长一点的停顿……接下来，我们用提问来感受语气变化：这样的声音，你会喜欢吗？最后，再用一句更有力量的话结尾：现在，就开始创作吧！';

function parseArgs(args) {
  const options = {
    filter: DEFAULT_FILTER,
    outputDir: DEFAULT_OUTPUT_DIR,
    text: DEFAULT_SAMPLE_TEXT,
    rate: '+0%',
    pitch: '+0Hz',
    volume: '+0%',
    overwrite: false,
    limit: 0
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];

    switch (arg) {
      case '--filter':
        options.filter = args[++i] || options.filter;
        break;
      case '--output-dir':
        options.outputDir = args[++i] || options.outputDir;
        break;
      case '--text':
        options.text = args[++i] || options.text;
        break;
      case '--text-file':
        options.text = fs.readFileSync(args[++i], 'utf-8').trim();
        break;
      case '--rate':
        options.rate = args[++i] || options.rate;
        break;
      case '--pitch':
        options.pitch = args[++i] || options.pitch;
        break;
      case '--volume':
        options.volume = args[++i] || options.volume;
        break;
      case '--limit':
        options.limit = parseInt(args[++i], 10) || 0;
        break;
      case '--overwrite':
        options.overwrite = true;
        break;
      case '--all':
        options.filter = '';
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function printUsage() {
  console.log('Usage:');
  console.log('  node templates/generate-voice-auditions.js [options]');
  console.log('');
  console.log('Options:');
  console.log(`  --filter <text>       Voice filter. Default: ${DEFAULT_FILTER}`);
  console.log(`  --output-dir <path>   Output folder. Default: ${DEFAULT_OUTPUT_DIR}`);
  console.log('  --text <text>         Sample text used for all voices');
  console.log('  --text-file <path>    Read sample text from file');
  console.log('  --rate <value>        edge-tts rate, e.g. +0%');
  console.log('  --pitch <value>       edge-tts pitch, e.g. +0Hz');
  console.log('  --volume <value>      edge-tts volume, e.g. +0%');
  console.log('  --limit <n>           Limit number of generated voices');
  console.log('  --overwrite           Overwrite existing mp3 files');
  console.log('  --all                 Ignore filter and generate every available voice');
  console.log('');
  console.log('Example:');
  console.log('  node templates/generate-voice-auditions.js --filter zh- --output-dir output/voice-auditions/zh-all');
  console.log('  node templates/generate-voice-auditions.js --all --output-dir output/voice-auditions/all');
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function sanitizeFileName(name) {
  return name.replace(/[<>:"/\\|?*]+/g, '_');
}

function buildIndex(config) {
  const lines = config.rows.map(row =>
    `| ${row.voice} | ${row.alias || '-'} | ${row.gender} | ${row.categories} | ${row.personalities} | [mp3](${encodeURI(row.fileName)}) |`
  );

  return `# Voice Auditions

Filter: \`${config.filter}\`

Rate: \`${config.rate}\`  
Pitch: \`${config.pitch}\`  
Volume: \`${config.volume}\`

Sample text:

> ${config.text.replace(/\r?\n/g, ' ')}

| Voice | Alias | Gender | Categories | Personalities | File |
|---|---|---|---|---|---|
${lines.join('\n')}
`;
}

function generateVoiceAuditions(options) {
  if (!options.text || !options.text.trim()) {
    throw new Error('Sample text is empty');
  }

  ensureDir(options.outputDir);

  const tempTextPath = path.join(options.outputDir, '_sample_text.txt');
  fs.writeFileSync(tempTextPath, options.text, 'utf-8');

  try {
    let voices = getAvailableVoices().filter(voice =>
      options.filter ? voice.name.toLowerCase().includes(options.filter.toLowerCase()) : true
    );

    if (options.limit > 0) {
      voices = voices.slice(0, options.limit);
    }

    if (voices.length === 0) {
      throw new Error(`No voices matched filter: ${options.filter}`);
    }

    console.log(`Matched voices: ${voices.length}`);
    console.log(`Output dir: ${options.outputDir}`);

    const rows = [];

    voices.forEach((voice, index) => {
      const fileName = `${sanitizeFileName(voice.name)}.mp3`;
      const filePath = path.join(options.outputDir, fileName);
      const alias = getAliasForVoice(voice.name);

      if (fs.existsSync(filePath) && !options.overwrite) {
        console.log(`[${index + 1}/${voices.length}] Skip existing ${voice.name}`);
      } else {
        console.log(`[${index + 1}/${voices.length}] Generate ${voice.name}`);
        execSync(
          `edge-tts --voice "${voice.name}" --file "${tempTextPath}" --rate "${options.rate}" --pitch "${options.pitch}" --volume "${options.volume}" --write-media "${filePath}"`,
          { stdio: 'pipe' }
        );
      }

      rows.push({
        voice: voice.name,
        alias: alias ? `${alias.alias}/${alias.short}` : '',
        gender: voice.gender,
        categories: voice.categories,
        personalities: voice.personalities,
        fileName
      });
    });

    const indexPath = path.join(options.outputDir, 'README.md');
    fs.writeFileSync(indexPath, buildIndex({
      filter: options.filter,
      rate: options.rate,
      pitch: options.pitch,
      volume: options.volume,
      text: options.text,
      rows
    }), 'utf-8');

    console.log(`\nIndex written: ${indexPath}`);
    return { count: rows.length, outputDir: options.outputDir, indexPath };
  } finally {
    if (fs.existsSync(tempTextPath)) {
      fs.unlinkSync(tempTextPath);
    }
  }
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.includes('--help') || args.includes('-h')) {
      printUsage();
      process.exit(0);
    }

    const result = generateVoiceAuditions(parseArgs(args));
    console.log(`Done! Generated ${result.count} audition files.`);
  } catch (error) {
    console.error('Error:', error.message || error);
    process.exit(1);
  }
}

module.exports = {
  DEFAULT_FILTER,
  DEFAULT_OUTPUT_DIR,
  DEFAULT_SAMPLE_TEXT,
  buildIndex,
  generateVoiceAuditions,
  parseArgs
};
