---
name: "t2v"
description: "Text to Video - 将文本内容分块处理，为每块独立生成口播稿、音频和PPT幻灯片，最终组装录制为视频。当用户需要将文字内容转换为视频时调用此 skill。"
---

# Text to Video (t2v)

将文本内容转换为专业视频。核心特点：**分块处理** — 每个内容分块独立生成口播稿、音频和幻灯片，最终自动组装并录制。

---

## 核心架构

```
用户内容 → 分块 → 每块独立处理 → 组装 → 录制
                    ├─ 口播稿
                    ├─ 音频 (Edge TTS)
                    └─ PPT 页 (HTML)
```

**与旧方案的区别**：
- 旧方案：整体写稿 → 整体音频 → 匹配时间戳 → 整体PPT
- 新方案：分块处理，每块独立生成音频和PPT，时间戳由音频时长自动计算

---

## 工作流程

### 阶段一：内容分析与分块（AI 完成）

**输入**：用户提供的文本内容、主题、资料或大纲

**输出**：N 个内容分块，每块对应视频的一个段落/页面

**分块原则**：
1. **每块一个核心概念** — 不要混合多个主题
2. **逻辑完整** — 每块能独立表达一个完整意思
3. **时长控制** — 每块对应 10-30 秒的口播（约 50-150 字口播稿）
4. **结构清晰** — 按「开场 → 背景/痛点 → 核心内容 → 总结」组织

**分块建议**：

| 内容角色 | 建议时长 | 口播稿字数 |
|---------|---------|-----------|
| 封面/开场 | 3-8 秒 | 20-50 字 |
| 背景/痛点 | 10-20 秒 | 60-120 字 |
| 核心内容（每个要点） | 15-25 秒 | 80-150 字 |
| 总结/结尾 | 5-10 秒 | 30-60 字 |

**分块后**，为每个分块创建目录：
```bash
output/chunks/chunk_0/   # 第 1 块
output/chunks/chunk_1/   # 第 2 块
output/chunks/chunk_2/   # 第 3 块
...
```

---

### 阶段二：逐块处理（AI + 脚本 交替完成）

对每个分块，依次完成三个步骤：

#### 步骤 2.1：编写口播稿（AI 完成）

为当前分块编写口播稿，保存到 `output/chunks/chunk_N/narration.txt`。

**口播稿规范**：
- 口语化，自然流畅，短句为主
- 每句 15-25 字，避免超过 30 字的长句
- 第一句概括本块主题
- 合理使用标点控制停顿（逗号 0.3s、句号 0.8s、省略号 1.2s）

**风格适配**：

| 内容主题 | 推荐风格 | 示例 |
|---------|---------|------|
| 教育/知识 | 温和专业 | "我们可以这样理解..." |
| 技术/学术 | 严谨客观 | "该算法的核心原理是..." |
| 商业/产品 | 自信有力 | "这个方案能够..." |
| 生活/情感 | 亲切自然 | "你有没有遇到过..." |

**内容充实原则**：
- 不要只写一句概括，要展开说明
- 包含背景、原理、优势、案例等细节
- 让听众有获得感

#### 步骤 2.2：生成音频（脚本完成）

**脚本**：`generate-chunk-audio.js`

```bash
node templates/generate-chunk-audio.js output/chunks/chunk_N/narration.txt output/chunks/chunk_N [voice]
```

支持三种传法：
- 直接传完整 voice 名称，例如 `zh-CN-YunxiNeural`
- 传中文别名，例如 `云希`
- 传英文简写，例如 `yunxi`

可查看本机完整 voice 列表：

```bash
node templates/generate-chunk-audio.js --list-voices
node templates/generate-chunk-audio.js --list-voices zh-CN
node templates/generate-chunk-audio.js --list-aliases
```

**输出**：
- `output/chunks/chunk_N/audio.mp3` — 分块音频
- `output/chunks/chunk_N/audio.vtt` — 分块字幕

**语音角色选择**：

| 风格 | 语音角色 | 适用场景 |
|-----|---------|---------|
| 温柔知性 | zh-CN-XiaoxiaoNeural | 教育、情感、生活 |
| 专业沉稳 | zh-CN-YunxiNeural | 商业、技术、学术 |
| 年轻活力 | zh-CN-XiaoyiNeural | 科普、娱乐、年轻化 |
| 成熟稳重 | zh-CN-YunjianNeural | 新闻、分析、严肃话题 |

**扩展中文别名**：

| 中文别名 | 英文简写 | Voice |
|---------|---------|-------|
| 晓晓 | xiaoxiao | zh-CN-XiaoxiaoNeural |
| 晓伊 | xiaoyi | zh-CN-XiaoyiNeural |
| 云健 | yunjian | zh-CN-YunjianNeural |
| 云希 | yunxi | zh-CN-YunxiNeural |
| 云夏 | yunxia | zh-CN-YunxiaNeural |
| 云扬 | yunyang | zh-CN-YunyangNeural |
| 小北 | xiaobei | zh-CN-liaoning-XiaobeiNeural |
| 小妮 | xiaoni | zh-CN-shaanxi-XiaoniNeural |
| 台湾小陈 | hsiaochen | zh-TW-HsiaoChenNeural |
| 台湾小雨 | hsiaoyu | zh-TW-HsiaoYuNeural |
| 台湾云哲 | yunjhe | zh-TW-YunJheNeural |
| 香港惠佳 | hiugaai | zh-HK-HiuGaaiNeural |
| 香港惠雯 | hiumaan | zh-HK-HiuMaanNeural |
| 香港云龙 | wanlung | zh-HK-WanLungNeural |

**注意**：整个视频应使用同一个语音角色，保持一致性。

#### 步骤 2.3：设计幻灯片页（AI 完成）

> **强制要求**：设计前必须完整阅读 [SLIDE_GUIDE.md](./SLIDE_GUIDE.md)，这是产出高质量幻灯片的核心指南。

为当前分块创建一个 HTML 幻灯片页，保存到 `output/chunks/chunk_N/slide.html`。

**关键规则**：
- 文件内容仅包含 **一个 `<section>` 元素**（和可选的 `<style>` 块）
- 不需要 `<html>`、`<head>`、`<body>` 等外层结构
- 这些 section 会由 assemble 脚本自动组装到 Reveal.js 演示文稿中

**slide.html 格式示例**：

```html
<style>
/* 可选：本页自定义样式（使用 chunkN- 前缀避免冲突） */
.chunk3-diagram { display: flex; gap: var(--sp-lg); }
</style>

<section data-background-color="#161628" class="bg-dots">
  <div class="slide-header-minimal">
    <h2>核心能力</h2>
  </div>
  <div class="slide-content">
    <div class="card-grid" style="grid-template-columns:repeat(3, 1fr);">
      <div class="card" data-accent="emerald">
        <div class="card-icon">&check;</div>
        <h4>智能音频</h4>
        <p>AI 语音合成，自然流畅</p>
      </div>
      <div class="card" data-accent="amber">
        <div class="card-icon">&rArr;</div>
        <h4>自动设计</h4>
        <p>专业幻灯片，一键生成</p>
      </div>
      <div class="card" data-accent="cyan">
        <div class="card-icon">&oplus;</div>
        <h4>模块热替换</h4>
        <p>不满意的部分单独重做</p>
      </div>
    </div>
  </div>
</section>
```

**设计质量红线**（详见 [SLIDE_GUIDE.md](./SLIDE_GUIDE.md)）：

1. **消除 AI 味** — 不堆 emoji 图标（用 HTML 实体/SVG 替代）、不千篇一律的布局、标题有具体信息量
2. **版式多样性** — 6 页演示至少用 4 种不同布局（封面、大字焦点、分栏、卡片、流程、数据、对比、引用等）
3. **视觉深度** — 使用设计变量（`var(--c-xxx)`）、背景交替变化、装饰性光晕（`.orb`）、纹理（`.bg-dots`）
4. **内容互补** — 幻灯片展示视觉信息（图表、流程图、数据可视化），不是照搬口播稿文字
5. **层级分明** — 焦点元素 2-3em，正文 0.85-0.95em，辅助 0.65-0.75em
6. **留白充足** — 宁可内容少，也不要塞满

---

### 阶段三：组装（脚本完成）

确保所有分块都已完成（每个 chunk_N 目录下有 audio.mp3 和 slide.html），然后运行组装脚本。

**脚本**：`assemble.js`

```bash
node templates/assemble.js output [title]
```

**功能**：
1. 扫描 `output/chunks/` 下所有 chunk_N 目录
2. 用 FFmpeg 将所有分块音频拼接为 `output/audio/narration.mp3`
3. 根据每块音频时长自动计算累积时间戳
4. 读取所有 `slide.html`，组装为 `output/slides/presentation.html`
5. 在 HTML 中嵌入 `window.slideTimestamps` 供录制使用

**时间戳自动计算原理**：
```
chunk_0 duration: 8.5s  → slide 0: start=0,    end=8.5
chunk_1 duration: 15.2s → slide 1: start=8.5,  end=23.7
chunk_2 duration: 20.1s → slide 2: start=23.7, end=43.8
...
```

无需手动匹配 VTT 时间戳，完全由分块音频时长决定。

**输出**：
- `output/audio/narration.mp3` — 完整音频
- `output/slides/presentation.html` — 完整演示文稿

---

### 阶段四：视频录制（脚本完成）

**脚本**：`record-video.js`

```bash
node templates/record-video.js output/audio/narration.mp3 output/slides/presentation.html output
```

**功能**：
1. 使用 Playwright 打开演示文稿 HTML
2. 根据嵌入的时间戳自动切换幻灯片并录屏
3. 用 FFmpeg 将录屏和音频合成为最终视频

**输出**：`output/final.mp4`

**视频规格**：
- 分辨率：1920x1080 (1080p)
- 视频编码：H.264，CRF 16（高质量）
- 音频编码：AAC，256kbps

**录制最佳实践（避免开场白屏）**：
- `waitUntil: 'networkidle'` — 确保所有外部资源（字体/CSS）加载完成
- 等待 `.reveal .slides` 容器可见且尺寸正确
- 预录制等待时间 ≥ 2000ms — 确保 Reveal.js 布局完全渲染
- 如仍有问题，增加等待时间或添加字体加载检测

---

## 完整使用示例

```bash
# 0. 进入 skill 目录
cd .trae/skills/t2v

# 1. AI 分析内容并分块，为每个分块创建目录和口播稿
#    output/chunks/chunk_0/narration.txt
#    output/chunks/chunk_1/narration.txt
#    output/chunks/chunk_2/narration.txt
#    ...

# 2. 为每个分块生成音频（逐块执行）
node templates/generate-chunk-audio.js output/chunks/chunk_0/narration.txt output/chunks/chunk_0 晓晓
node templates/generate-chunk-audio.js output/chunks/chunk_1/narration.txt output/chunks/chunk_1 晓晓
node templates/generate-chunk-audio.js output/chunks/chunk_2/narration.txt output/chunks/chunk_2 晓晓
# ...

# 3. AI 为每个分块设计幻灯片页
#    output/chunks/chunk_0/slide.html
#    output/chunks/chunk_1/slide.html
#    output/chunks/chunk_2/slide.html
#    ...

# 4. 组装
node templates/assemble.js output "我的演示视频"

# 5. 录制
node templates/record-video.js output/audio/narration.mp3 output/slides/presentation.html output

# 6. 查看结果
ls output/final.mp4
```

---

## 逐块处理的实际操作流程

AI 处理每个分块时，应按以下流程操作：

```
for chunk_N in all_chunks:
  1. 写 narration.txt   → Write 到 output/chunks/chunk_N/narration.txt
  2. 跑 generate-chunk-audio.js → Bash 执行
  3. 写 slide.html       → Write 到 output/chunks/chunk_N/slide.html
```

**每个分块完成后再处理下一个**，这样可以：
- 根据生成的音频时长调整下一块的内容
- 发现问题及时修正
- 保持上下文连贯

**单块重新生成**：如果某块音频质量不好，只需重新生成该块：
```bash
# 重新生成 chunk_2 的音频
node templates/generate-chunk-audio.js output/chunks/chunk_2/narration.txt output/chunks/chunk_2

# 重新组装（不影响其他分块）
node templates/assemble.js output
```

---

## 文件结构

```
output/
├── chunks/
│   ├── chunk_0/
│   │   ├── narration.txt    # 口播稿
│   │   ├── audio.mp3        # 分块音频
│   │   ├── audio.vtt        # 分块字幕
│   │   └── slide.html       # 分块幻灯片（仅 <section>）
│   ├── chunk_1/
│   │   ├── narration.txt
│   │   ├── audio.mp3
│   │   ├── audio.vtt
│   │   └── slide.html
│   └── ...
├── audio/
│   └── narration.mp3        # 合并后的完整音频
├── slides/
│   └── presentation.html    # 组装后的完整演示文稿
└── final.mp4                # 最终视频
```

---

## 依赖

- **Node.js** — 运行脚本
- **Edge TTS** (`edge-tts`) — 语音合成，需通过 `pip install edge-tts` 安装
- **FFmpeg** / **FFprobe** — 音频拼接、音视频合成
- **Playwright** — 浏览器录屏，需通过 `npm install playwright` 安装
- **Chrome/Chromium** — 浏览器引擎

---

## 常见问题

### 音频拼接后有明显断点

**原因**：相邻分块的口播稿结尾/开头不够连贯

**解决**：
1. 编写口播稿时注意前后分块的过渡
2. 分块间可以自然停顿（句号结尾），不需要强行连接
3. 如果问题严重，检查分块的切分是否合理

### 幻灯片不切换

**原因**：
1. assemble 脚本未正确生成 `window.slideTimestamps`
2. slide.html 格式不正确（不是单独的 `<section>`）

**解决**：
1. 在浏览器中打开 `presentation.html`，检查控制台中的 `window.slideTimestamps`
2. 确保每个 slide.html 只包含一个 `<section>` 元素

### 某块音频质量差

**优势**：分块架构下只需重新生成该块音频：
```bash
# 修改口播稿后重新生成
node templates/generate-chunk-audio.js output/chunks/chunk_2/narration.txt output/chunks/chunk_2

# 重新组装 + 录制
node templates/assemble.js output
node templates/record-video.js output/audio/narration.mp3 output/slides/presentation.html output
```

---

## 经验总结

### 分块处理的优势

1. **质量可控** — 每块独立生成，质量不好可以单独重做
2. **时间戳自动化** — 无需手动匹配 VTT，时间戳由音频时长自动计算
3. **并行友好** — 多个分块的口播稿可以一次性写好
4. **迭代方便** — 修改一块不影响其他分块

### 口播稿编写要点

1. 每块 50-150 字，控制在 10-30 秒
2. 短句为主，每句 15-25 字
3. 第一句概括主题
4. 合理使用标点控制停顿
5. 前后分块注意过渡连接

### 幻灯片设计要点

1. 每个 slide.html 只包含一个 `<section>`
2. **必须阅读 [SLIDE_GUIDE.md](./SLIDE_GUIDE.md)** — 这是设计高质量幻灯片的完整指南
3. 消除 AI 味：不堆 emoji、不千篇一律、标题有信息量
4. 版式多样化：6 页演示至少 4 种不同布局
5. 使用设计变量（`var(--c-xxx)`、`var(--sp-xxx)`）而非硬编码值
6. 使用 HTML 实体（`&check;` `&rarr;`）或 SVG 替代 emoji 图标
7. 自定义样式使用 `chunkN-` 前缀类名避免冲突

---

## Troubleshooting Notes (2026-03)

### 1. First-frame white flash in recorded video

Root cause:
- Playwright video recording starts before the slide deck is fully painted.
- The white flash exists in the recorded source video before audio muxing.

Fix:
- In `record-video.js`, force the browser default background color before navigation.
- Wait for `networkidle`, `Reveal.isReady()`, and a visible `.reveal .slides` container.
- Call `window.prepareRecording()` before timing starts.
- Trim the preroll from video with FFmpeg so the final MP4 starts on the first fully rendered slide.

Checklist:
- `page.goto(..., { waitUntil: 'networkidle' })`
- `Reveal.isReady()`
- `.reveal .slides` is visible and has non-zero size
- preroll trim is applied to video, not audio

### 2. Theme/background color not updating as expected

Root cause:
- `data-background-color` on each `<section>` overrides theme variables.
- Legacy chunk slides may still contain old cold-color hex values.
- Chunk-local CSS may contain hard-coded cover/end gradients.
- Loading `reveal.js` theme `black.css` can fight the intended custom palette.

Fix:
- Do not load `theme/black.css` in the assembled presentation.
- Normalize legacy `data-background-color` values during assembly.
- Normalize hard-coded cover/end gradients during assembly.
- Prefer warm dark hex colors directly in section backgrounds when using Reveal backgrounds.

Rule:
- For Reveal slide backgrounds, do not rely on CSS variables inside `data-background-color`.
- Use explicit hex values for section background attributes, and keep them aligned with the active palette.

### 3. Icon entity compatibility

Root cause:
- Some named entities are invalid or inconsistently supported. Example: `&pen;`.

Fix:
- Prefer numeric entities or inline SVG for icons.
- Replace invalid entities during assembly if needed.

Recommended examples:
- pen: `&#9998;`
- music: `&#9835;`
- grid: `&#9638;`

### 4. Contrast on warm dark themes

Guideline:
- On warm dark backgrounds, body text should not use low-contrast brown/gray by default.
- Important list text and callout text should use `var(--c-text-primary)`.
- Accent labels can use `var(--c-accent-warm)`, but paragraph text should remain high-contrast.

Checks before recording:
- flow cards readable at 100% zoom
- highlight/callout boxes readable without squinting
- raw text inside custom nodes explicitly sets text color when needed
