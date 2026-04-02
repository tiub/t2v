# t2v - Text to Video

将文本内容转换为视频。核心特点：**分块处理** — 每个内容分块独立生成口播稿、音频和幻灯片，最终自动组装并录制。

文本转视频 / 文本转ppt

## 特性

- 🎬 **分块处理架构**：每个内容分块独立生成，提高质量可控性
- 🎙️ **Edge TTS 语音合成**：高质量中文语音
- 📊 **Reveal.js 幻灯片**：专业级演示文稿
- 🔧 **模块化设计**：不满意的部分可单独重做
- 📹 **自动录制**：根据音频时长自动切换幻灯片

## 工作流程

```
用户内容 → 分块 → 每块独立处理 → 组装 → 录制
                    ├─ 口播稿
                    ├─ 音频 (Edge TTS)
                    └─ PPT 页 (HTML)
```

## 项目结构

```
t2v/
├── input/                    # 输入脚本
│   └── t2v-intro-script.txt
├── output/
│   ├── chunks/              # 分块内容
│   │   └── chunk_0/        # 每个分块包含
│   │       ├── narration.txt   # 口播稿
│   │       ├── audio.mp3       # 音频
│   │       ├── audio.vtt       # 字幕
│   │       └── slide.html      # 幻灯片
│   └── voice-auditions/    # 音色测试文件
├── templates/               # 核心脚本
│   ├── create-chunks.js     # 分块创建
│   ├── generate-chunk-audio.js  # 音频生成
│   ├── assemble.js          # 演示文稿组装
│   └── record-video.js      # 视频录制
├── SKILL.md                # 完整使用指南
├── SLIDE_GUIDE.md          # 幻灯片设计指南
└── VOICE_GUIDE.md          # 语音配置指南
```

## 快速开始

1. **安装依赖**
```bash
npm install
```

2. **准备输入脚本**
编辑 `input/t2v-intro-script.txt`，按 `chunk_N:` 格式分块

3. **创建分块**
```bash
node create-chunks.js
```

4. **生成音频**（以 chunk_0 为例）
```bash
node templates/generate-chunk-audio.js output/chunks/chunk_0/narration.txt output/chunks/chunk_0 晓晓
```

5. **设计幻灯片**
为每个 chunk 编写 `slide.html`（参考 SLIDE_GUIDE.md）

6. **组装**
```bash
node templates/assemble.js output "演示标题"
```

7. **录制视频**
```bash
node templates/record-video.js output/audio/narration.mp3 output/slides/presentation.html output
```

## 依赖

- **Node.js** - 运行脚本
- **Edge TTS** - 语音合成：`pip install edge-tts`
- **FFmpeg/FFprobe** - 音频拼接、音视频合成
- **Playwright** - 浏览器录屏
- **Chrome/Chromium** - 浏览器引擎

## 文档

- [SKILL.md](SKILL.md) - 完整使用指南
- [SLIDE_GUIDE.md](SLIDE_GUIDE.md) - 幻灯片设计指南
- [VOICE_GUIDE.md](VOICE_GUIDE.md) - 语音配置指南

## License

MIT
