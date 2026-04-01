const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RECORDING_BACKGROUND = Object.freeze({
  css: '#0f0a14',
  cdp: { r: 15, g: 10, b: 20, a: 1 }
});

/**
 * 录制视频：将 Reveal.js 演示文稿和音频合成为视频
 *
 * 使用方式：
 *   node record-video.js <audio-path> <html-path> [output-dir]
 *
 * 输入：
 *   - audio-path: 合并后的音频文件（MP3）
 *   - html-path:  组装后的演示文稿 HTML
 *   - output-dir: 输出目录（可选，默认 ./output）
 *
 * 输出：
 *   - <output-dir>/final.mp4
 */

async function recordVideo(config) {
  const {
    audioPath,
    htmlPath,
    outputDir = './output'
  } = config;

  // 验证输入文件
  if (!fs.existsSync(audioPath)) {
    throw new Error(`Audio file not found: ${audioPath}`);
  }
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`HTML file not found: ${htmlPath}`);
  }

  // 获取音频时长
  console.log('=== Step 1: Load Audio ===');
  const audioDuration = getAudioDuration(audioPath);
  console.log(`Audio: ${audioPath}`);
  console.log(`Duration: ${audioDuration.toFixed(2)}s`);

  // 从 HTML 中提取时间戳
  console.log('\n=== Step 2: Extract Timestamps ===');
  const timestamps = extractTimestampsFromHTML(htmlPath);

  if (!timestamps || timestamps.length === 0) {
    throw new Error('No timestamps found in HTML. Ensure window.slideTimestamps is defined.');
  }

  console.log(`Found ${timestamps.length} slide timestamps:`);
  timestamps.forEach((t, i) => {
    console.log(`  Slide ${t.slide}: ${t.start}s - ${t.end}s (${(t.end - t.start).toFixed(1)}s)`);
  });

  // 创建视频输出目录
  const videoDir = path.join(outputDir, 'playwright-videos');
  if (!fs.existsSync(videoDir)) {
    fs.mkdirSync(videoDir, { recursive: true });
  }

  // ========== 录制视频 ==========
  console.log('\n=== Step 3: Record Video ===');
  console.log('Starting Playwright...');

  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--force-device-scale-factor=2']
  });

  const absolutePath = path.resolve(htmlPath);
  const url = `file://${absolutePath}`;

  // 创建录制 context
  console.log('Creating recording context...');
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: videoDir,
      size: { width: 1920, height: 1080 }
    },
    deviceScaleFactor: 2,
    isMobile: false,
    reducedMotion: 'no-preference'
  });

  const recordingStartedAt = Date.now();
  const page = await context.newPage();
  const cdpSession = await context.newCDPSession(page);

  try {
    await cdpSession.send('Emulation.setDefaultBackgroundColorOverride', {
      color: RECORDING_BACKGROUND.cdp
    });

    await page.addInitScript((backgroundColor) => {
      document.documentElement.style.background = backgroundColor;
      document.documentElement.style.backgroundColor = backgroundColor;

      const applyBodyBackground = () => {
        if (!document.body) return;
        document.body.style.background = backgroundColor;
        document.body.style.backgroundColor = backgroundColor;
        document.body.style.margin = '0';
      };

      applyBodyBackground();
      document.addEventListener('DOMContentLoaded', applyBodyBackground, { once: true });
    }, RECORDING_BACKGROUND.css);
    // 加载页面 - 使用 networkidle 确保所有外部资源（字体/CSS）加载完成
    console.log('Loading slides...');
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });

    // 等待 Reveal.js 初始化完成
    await page.waitForFunction(
      () => typeof Reveal !== 'undefined' && Reveal.isReady && Reveal.isReady(),
      { timeout: 15000 }
    );

    // 确保在第一张幻灯片
    await page.evaluate(() => {
      if (typeof goToSlide === 'function') {
        goToSlide(0);
      } else {
        Reveal.slide(0);
      }
    });

    // 等待渲染完成 - 增加到 4000ms 确保字体/CSS/布局完全加载
    // 避免开场白屏：等待 slides 容器可见且尺寸正确
    await page.waitForSelector('.reveal .slides', { state: 'visible', timeout: 5000 });
    await page.waitForFunction(
      () => {
        const slides = document.querySelector('.reveal .slides');
        return slides && slides.offsetWidth > 0 && slides.offsetHeight > 0;
      },
      { timeout: 5000 }
    );
    await new Promise(resolve => setTimeout(resolve, 4000));
    await page.evaluate(async () => {
      if (typeof window.prepareRecording === 'function') {
        await new Promise(resolve => window.prepareRecording(resolve));
      }

      await new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      );
    });
    console.log('Slides loaded, first slide ready');

    // 开始录制控制循环
    console.log('Recording started...');
    const startTime = Date.now();
    const prerollDuration = Math.max(0, (startTime - recordingStartedAt) / 1000);
    console.log(`Trim preroll: ${prerollDuration.toFixed(2)}s`);
    let currentSlide = 0;
    let isRunning = true;

    const controlLoop = async () => {
      while (isRunning) {
        const elapsed = (Date.now() - startTime) / 1000;

        // 查找当前应该显示的幻灯片
        let targetSlide = 0;
        for (let i = timestamps.length - 1; i >= 0; i--) {
          if (elapsed >= timestamps[i].start) {
            targetSlide = timestamps[i].slide;
            break;
          }
        }

        // 切换幻灯片
        if (targetSlide !== currentSlide) {
          try {
            await page.evaluate((slideIndex) => {
              if (typeof goToSlide === 'function') {
                goToSlide(slideIndex);
              } else if (typeof Reveal !== 'undefined') {
                Reveal.slide(slideIndex);
              }
            }, targetSlide);
            console.log(`  Switched to slide ${targetSlide} at ${elapsed.toFixed(2)}s`);
            currentSlide = targetSlide;
          } catch (e) {
            console.warn('  Slide switch error:', e.message);
          }
        }

        // 检查是否结束
        if (elapsed >= audioDuration + 2) {
          isRunning = false;
          break;
        }

        // 每 100ms 检查一次
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    };

    // 启动控制循环
    const controlPromise = controlLoop();

    // 等待录制完成（音频时长 + 3秒缓冲）
    await new Promise(resolve => setTimeout(resolve, (audioDuration + 3) * 1000));
    isRunning = false;
    await controlPromise;

    console.log('Recording finished');

    // 关闭浏览器（确保视频保存）
    await page.close();
    await context.close();
    await browser.close();

    // 获取录制的视频文件
    const videoFiles = fs.readdirSync(videoDir)
      .filter(f => f.endsWith('.webm'))
      .map(f => ({
        name: f,
        path: path.join(videoDir, f),
        mtime: fs.statSync(path.join(videoDir, f)).mtime
      }))
      .sort((a, b) => b.mtime - a.mtime);

    if (videoFiles.length === 0) {
      throw new Error('No video file found after recording');
    }

    const sourceVideo = videoFiles[0].path;
    const tempVideo = path.join(outputDir, 'final.webm');
    fs.copyFileSync(sourceVideo, tempVideo);
    console.log(`Video recorded: ${tempVideo}`);

    // ========== 合成音视频 ==========
    console.log('\n=== Step 4: Combine Audio & Video ===');
    const finalPath = path.join(outputDir, 'final.mp4');

    try {
      const videoTrimFilter = prerollDuration > 0.02
        ? `-filter:v "trim=start=${prerollDuration.toFixed(3)},setpts=PTS-STARTPTS" `
        : '';
      const ffmpegCmd = `ffmpeg -y -i "${tempVideo}" -i "${audioPath}" ` +
        videoTrimFilter +
        `-c:v libx264 -preset veryslow -crf 16 -pix_fmt yuv420p ` +
        `-profile:v high -level 4.2 ` +
        `-c:a aac -b:a 256k ` +
        `-movflags +faststart ` +
        `-shortest "${finalPath}"`;

      execSync(ffmpegCmd, { stdio: 'inherit' });

      console.log('\nVideo created successfully!');
      console.log(`  Output: ${finalPath}`);
      console.log(`  Duration: ${audioDuration.toFixed(2)}s`);
      console.log(`  Slides: ${timestamps.length}`);

      return finalPath;

    } catch (error) {
      console.log(`\nFFmpeg conversion failed, using WebM format`);
      console.log(`  Output: ${tempVideo}`);
      return tempVideo;
    }

  } catch (error) {
    await context.close();
    await browser.close();
    throw error;
  }
}

/**
 * 从 HTML 中提取 window.slideTimestamps 数组
 */
function extractTimestampsFromHTML(htmlPath) {
  try {
    const html = fs.readFileSync(htmlPath, 'utf-8');
    const patterns = [
      /window\.slideTimestamps\s*=\s*(\[[\s\S]*?\]);/,
      /const\s+timestamps\s*=\s*(\[[\s\S]*?\]);/,
      /var\s+timestamps\s*=\s*(\[[\s\S]*?\]);/,
      /let\s+timestamps\s*=\s*(\[[\s\S]*?\]);/
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        console.log('Found timestamps in HTML');
        return eval(match[1]);
      }
    }
  } catch (e) {
    console.warn('Failed to parse timestamps from HTML:', e.message);
  }
  return null;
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
    console.warn('Could not get audio duration');
    return 120;
  }
}

// CLI 入口
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.log('Usage: node record-video.js <audio-path> <html-path> [output-dir]');
    console.log('');
    console.log('Examples:');
    console.log('  node record-video.js output/audio/narration.mp3 output/slides/presentation.html output');
    console.log('');
    console.log('Prerequisites:');
    console.log('  - Audio file (MP3)');
    console.log('  - Presentation HTML with embedded timestamps');
    console.log('  - Chrome/Chromium installed');
    console.log('  - FFmpeg installed');
    process.exit(1);
  }

  const [audioPath, htmlPath, outputDir] = args;

  recordVideo({
    audioPath,
    htmlPath,
    outputDir: outputDir || './output'
  }).then(result => {
    console.log(`\nDone! Video saved to: ${result}`);
  }).catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
}

module.exports = { recordVideo };
