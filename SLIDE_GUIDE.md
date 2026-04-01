# PPT 幻灯片设计指南 v2.0

> **强制要求**：在设计每个分块的 slide.html 前，必须完整阅读本指南。
> 本指南的目标是消除 AI 生成幻灯片的典型通病，产出媲美专业设计师水准的视觉作品。

---

## 一、核心反模式 —— 必须避免的 "AI 味"

以下是 AI 生成幻灯片最常见的问题。**每设计一页都要对照检查，一个都不能犯**。

### 1.1 绝对禁止

| 反模式 | 为什么差 | 正确做法 |
|--------|---------|---------|
| 每页都用 emoji 做图标 | emoji 是 AI 生成内容的第一标志，廉价感强烈 | 用 CSS 形状、SVG 路径、Unicode 数学符号（`\2192` `\2713` `\25CF`），或不用图标 |
| 每页布局完全相同（header + content） | 像模板批量产出，毫无设计感 | 至少 3 种不同的版式，混合使用 |
| 所有内容页同一个背景色 | 视觉疲劳，缺乏节奏 | 在深色系内做细微变化，或使用渐变、纹理、装饰 |
| 标题都用 "核心xxx" "关键xxx" | 空洞的 AI 套话 | 用具体、有信息量的标题 |
| 每个卡片/列表项结构都一模一样 | 机械重复 | 在统一中做差异化：不同强调色、不同大小、不同布局方向 |
| 大量 inline style | 代码混乱，难维护 | 使用框架预置类或 `<style>` 块中定义类 |

### 1.2 克制使用

| 元素 | 限制 |
|------|------|
| Emoji | 整个演示最多 2-3 个页面使用 emoji，且每页不超过 1 个。封面可以用 1 个，结尾可以用 1 个。内容页优先不用 |
| 圆角卡片 | 不是每页都用卡片网格。卡片适合展示并列的 3-4 个要点，不适合叙事或强调 |
| 渐变文字 | 仅用于封面标题或关键数字，不要泛滥使用 |
| 动画类 | 每页最多 3-4 个动画元素，且间隔 >=0.15s |
| 感叹号 | 不要用感叹号。让内容自己说话 |

---

## 二、设计原则

### 2.1 视觉层级金字塔

每页只有 **一个视觉焦点**，观众的眼睛应该按以下顺序移动：

```
  [1] 焦点元素 — 占页面 40%+ 视觉权重（大数字、核心图示、关键短语）
  [2] 支撑内容 — 解释焦点的细节（列表、小卡片、辅助文字）
  [3] 背景信息 — 标签、来源、辅助装饰（几乎不需要主动阅读）
```

**实现方式**：通过字号差异（焦点 2-3em vs 辅助 0.7-0.8em）、颜色对比（亮 vs 暗）、空间占比来建立层级。

### 2.2 排版节奏

幻灯片不是文档。遵循以下字号体系：

| 层级 | 字号 | 权重 | 颜色变量 | 用途 |
|------|------|------|---------|------|
| 超大焦点 | 2.4-3.2em | 800-900 | `--c-text-primary` | 封面标题、关键数字、核心短语 |
| 主标题 | 1.4-1.8em | 700 | `--c-text-primary` | 页面标题 |
| 副标题/重点 | 1.0-1.2em | 600 | `--c-text-primary` | 卡片标题、要点 |
| 正文 | 0.85-0.95em | 400-500 | `--c-text-secondary` | 说明文字 |
| 辅助/标签 | 0.65-0.75em | 500-600 | `--c-text-tertiary` | 标签、来源、脚注 |

**关键**：相邻层级字号比至少 1.3x。如果 h2 是 1.6em，正文应 <=1.0em，不要 1.4em。

### 2.3 留白即呼吸

- 页面内边距：`56px 72px`（框架已设定）
- 标题与内容间：`24-32px`
- 卡片/块间距：`16-20px`
- **宁可内容少，也不要塞满** — 如果一页放不下，拆成两页

### 2.4 配色策略

框架定义了完整的色彩变量。在 CSS 样式中使用变量（`var(--c-xxx)`），但在 `data-background-color` 属性中必须使用十六进制值（Reveal.js 不支持 CSS 变量）。

**推荐：暖色调配色方案**（更具视觉吸引力和情感温度）：
```
封面页 → data-background-gradient="linear-gradient(160deg, #0f0a14 0%, #1a1020 40%, #2a1530 100%)"
内容页 A → data-background-color="#14101a"      (--c-bg-primary，暖黑)
内容页 B → data-background-color="#1a1520"      (--c-bg-elevated，略浅，制造对比)
内容页 C → data-background-color="#0f0a14"      (--c-bg-deep，更深，制造沉浸感)
结尾页 → data-background-gradient="linear-gradient(135deg, #ea580c 0%, #dc2626 50%, #b91c1c 100%)"

主要强调色 → --c-accent-primary    Amber  #f59e0b
次要/变体 → --c-accent-secondary  Orange #ea580c
点缀/深度 → --c-accent-tertiary  Red    #dc2626
正面/成功 → --c-accent-emerald    Green  #10b981
否定/问题 → --c-accent-rose       Rose   #f43f5e
```

**可选：冷色调配色方案**（科技感、专业感）：
```
封面页 → data-background-gradient="linear-gradient(160deg, #0a0a1a 0%, #111132 40%, #1a1050 100%)"
结尾页 → data-background-gradient="linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #a855f7 100%)"

主要强调色 → --c-accent-primary    Indigo #6366f1
次要/变体 → --c-accent-secondary  Violet #8b5cf6
点缀/深度 → --c-accent-tertiary   Light Violet #a78bfa
```

---

## 三、slide.html 文件规范

### 3.1 基本格式

```html
<!-- 可选：自定义样式（必须使用 chunkN- 前缀） -->
<style>
.chunk2-xxx { ... }
</style>

<!-- 必须：单个 section 元素 -->
<section data-background-color="#0f0f1e">
  <!-- 页面内容 -->
</section>
```

**禁止**：`<html>` `<head>` `<body>` 等外层标签、Reveal.js 脚本/样式引用、多个 `<section>`

### 3.2 背景设置方式

```html
<!-- 纯色 -->
<section data-background-color="#0f0f1e">

<!-- 渐变 -->
<section data-background-gradient="linear-gradient(160deg, #0a0a1a 0%, #111132 40%, #1a1050 100%)">

<!-- 带 CSS 类（使用纹理背景） -->
<section data-background-color="#0f0f1e" class="bg-dots">
```

---

## 四、布局范式库

### 重要：版式多样性规则

一个 6 页的演示，**至少使用 4 种不同的布局范式**。以下是可用的范式：

---

### 4.1 封面页 — 品牌感开场

封面是第一印象。不要只写标题+副标题，要有视觉锚点。

```html
<section class="center" data-background-gradient="linear-gradient(160deg, #0a0a1a 0%, #111132 40%, #1a1050 100%)">
  <!-- 装饰性背景光晕 -->
  <div class="orb orb-indigo" style="width:400px;height:400px;top:-150px;right:-100px;"></div>
  <div class="orb orb-violet" style="width:300px;height:300px;bottom:-100px;left:-80px;"></div>

  <div class="cover-content">
    <div class="slide-tag">Product Overview</div>
    <h1>产品名称</h1>
    <p class="subtitle">一句话价值主张，用最少的字传递最核心的信息</p>
    <p class="tagline">by Team Name &middot; 2026</p>
  </div>
</section>
```

**要点**：
- 使用 `.slide-tag` 小标签提供语境（如 "INTRODUCTION"、"CASE STUDY"）
- 使用 `.orb` 装饰性光晕增加视觉深度
- 标题用短语，不用长句
- 副标题颜色克制 `--c-text-secondary`

---

### 4.2 大字焦点页 — 一句话说透

当一页只需要传递一个核心信息时，让文字本身成为设计。

```html
<section data-background-color="#0a0a14">
  <div class="slide-content" style="justify-content:center;align-items:center;text-align:center;">
    <p style="font-size:0.75em;color:var(--c-text-tertiary);margin-bottom:var(--sp-lg);font-weight:500;letter-spacing:0.08em;text-transform:uppercase;font-family:var(--font-en);">The Problem</p>
    <h2 style="font-size:2.2em;font-weight:800;max-width:800px;line-height:1.3;">
      传统方式需要 <span class="text-gradient">十几个小时</span>
      才能完成一个五分钟的视频
    </h2>
    <p style="font-size:0.85em;color:var(--c-text-tertiary);margin-top:var(--sp-xl);max-width:600px;line-height:1.7;">
      写脚本、录音、做 PPT、剪辑合成 —— 每一步都是时间黑洞
    </p>
  </div>
</section>
```

**要点**：
- 焦点句用 `2.0-2.4em`，配合 `.text-gradient` 高亮关键词
- 上方加英文小标签，提供页面语境
- 辅助说明用 `0.85em` + `--c-text-tertiary`
- `max-width` 控制行宽，不要让文字跑满全屏

---

### 4.3 分栏页 — 文字 + 视觉

将页面分为左右两栏，一侧文字叙述，一侧视觉元素。

```html
<section data-background-color="#0f0f1e">
  <div class="split-layout">
    <div class="split-text">
      <div class="slide-tag">Solution</div>
      <h2 style="margin:var(--sp-md) 0 var(--sp-lg);">分块处理架构</h2>
      <p style="color:var(--c-text-secondary);font-size:0.9em;line-height:1.8;margin-bottom:var(--sp-lg);">
        将内容拆分为独立模块，每个模块包含口播稿、音频和幻灯片。任何模块不满意，只需重做那一个。
      </p>
      <ul class="feature-list">
        <li><strong>独立生成</strong> — 各模块互不影响</li>
        <li><strong>精准控制</strong> — 逐块调优质量</li>
        <li><strong>灵活修改</strong> — 改一块不动其他</li>
      </ul>
    </div>
    <div class="split-visual">
      <!-- 右侧放架构图 / 流程图 / 数据可视化 -->
      <div class="arch-flow" style="flex-direction:column;gap:var(--sp-sm);">
        <div class="arch-node accent">
          <h5>内容分块</h5>
          <p>AI 分析 &rarr; N 个模块</p>
        </div>
        <div class="arch-arrow" style="transform:rotate(90deg);">&rarr;</div>
        <div style="display:flex;gap:var(--sp-sm);">
          <div class="arch-node"><h5>口播稿</h5></div>
          <div class="arch-node"><h5>音频</h5></div>
          <div class="arch-node"><h5>幻灯片</h5></div>
        </div>
        <div class="arch-arrow" style="transform:rotate(90deg);">&rarr;</div>
        <div class="arch-node accent">
          <h5>自动组装</h5>
          <p>合成最终视频</p>
        </div>
      </div>
    </div>
  </div>
</section>
```

**要点**：
- 左文右图是最经典的演示布局之一，打破纯内容页的单调
- 右侧可以是：架构图（`.arch-flow`）、数据图表（`.progress-list`）、指标面板（`.metric-grid`）、代码块（`.code-block`）
- 使用 `.split-layout`（1:1）或 `.split-layout-wide`（3:2）

---

### 4.4 卡片页 — 并列展示

适合展示 3-4 个并列的功能点、特性或优势。

```html
<section data-background-color="#161628" class="bg-dots">
  <div class="slide-header-minimal">
    <h2>核心能力</h2>
  </div>
  <div class="slide-content">
    <div class="card-grid" style="grid-template-columns:repeat(3, 1fr);">
      <div class="card" data-accent="emerald">
        <div class="card-icon">&check;</div>
        <h4>智能分块</h4>
        <p>AI 自动分析内容结构，将长文拆分为逻辑完整的独立模块</p>
      </div>
      <div class="card" data-accent="amber">
        <div class="card-icon">&rArr;</div>
        <h4>自动合成</h4>
        <p>音频拼接、时间戳计算、幻灯片组装全部自动完成</p>
      </div>
      <div class="card" data-accent="cyan">
        <div class="card-icon">&oplus;</div>
        <h4>模块热替换</h4>
        <p>任何模块质量不满意，单独重新生成即可，无需全部重来</p>
      </div>
    </div>
  </div>
</section>
```

**要点**：
- 使用 `data-accent` 属性让不同卡片有不同强调色（emerald / amber / rose / cyan）
- `.card-icon` 内用 HTML 实体（`&check;` `&rArr;` `&oplus;`）代替 emoji
- 使用 `.slide-header-minimal`（左侧竖线标题）代替 `.slide-header`（emoji 标题），更专业
- 背景加 `.bg-dots` 纹理增加层次
- 3 个卡片时指定 `grid-template-columns:repeat(3, 1fr)`

---

### 4.5 竖向流程页 — 步骤叙事

适合展示有先后顺序的流程或方法论。

```html
<section data-background-color="#0f0f1e">
  <div class="slide-header-minimal">
    <h2>工作流程</h2>
  </div>
  <div class="slide-content">
    <div class="steps-vertical">
      <div class="step-v-item">
        <h4>内容分析与分块</h4>
        <p>AI 分析用户提供的文本，按逻辑拆分为多个独立模块，每个模块对应一个视频段落</p>
      </div>
      <div class="step-v-item">
        <h4>逐块生成口播稿</h4>
        <p>为每个模块编写口语化的讲述稿，控制在 50-150 字，确保自然流畅</p>
      </div>
      <div class="step-v-item">
        <h4>音频合成与幻灯片设计</h4>
        <p>Edge TTS 生成语音，同步设计与口播稿互补的视觉幻灯片</p>
      </div>
      <div class="step-v-item">
        <h4>自动组装与录制</h4>
        <p>FFmpeg 拼接音频，Playwright 录制演示，自动输出最终 1080p 视频</p>
      </div>
    </div>
  </div>
</section>
```

**要点**：
- `.steps-vertical` 用左侧时间线连接各步骤，比横向箭头更优雅
- 每步有标题 `h4` + 描述 `p`，信息密度适中
- 适合 3-5 个步骤。超过 5 个请拆页

---

### 4.6 横向流程页 — 简洁展示

适合 3-4 步的简单流程，需要一眼看全。

```html
<section data-background-color="#0f0f1e">
  <div class="slide-header-minimal">
    <h2>三步完成</h2>
  </div>
  <div class="slide-content">
    <div class="steps-flow">
      <div class="step-item">
        <div class="step-num">01</div>
        <div class="step-title">输入文本</div>
        <div class="step-desc">提供任何形式的文字内容</div>
      </div>
      <div class="step-arrow">&rarr;</div>
      <div class="step-item">
        <div class="step-num">02</div>
        <div class="step-title">AI 处理</div>
        <div class="step-desc">分块、配音、设计一站完成</div>
      </div>
      <div class="step-arrow">&rarr;</div>
      <div class="step-item">
        <div class="step-num">03</div>
        <div class="step-title">输出视频</div>
        <div class="step-desc">1080p 专业品质视频</div>
      </div>
    </div>
  </div>
</section>
```

**要点**：
- `.step-num` 使用等宽数字 `01` `02` `03`，比 emoji 更专业
- `.step-desc` 提供额外细节
- 箭头使用 HTML 实体 `&rarr;` 而非 emoji

---

### 4.7 数据指标页 — 数字说话

适合展示关键数据、成果、对比。

```html
<section data-background-color="#0a0a14">
  <div class="slide-content" style="justify-content:center;">
    <div class="slide-tag" style="align-self:flex-start;">Performance</div>
    <h2 style="margin:var(--sp-md) 0 var(--sp-xl);">效率提升</h2>

    <div class="metric-grid" style="grid-template-columns:repeat(3, 1fr);">
      <div class="metric-card">
        <span class="metric-label">制作时间</span>
        <span class="metric-value font-en">5<span class="stat-unit"> min</span></span>
        <span class="metric-change up">&darr; 90% vs \4F20\7EDF\65B9\5F0F</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">音画同步</span>
        <span class="metric-value font-en">99.8<span class="stat-unit">%</span></span>
        <span class="metric-change up">自动时间戳</span>
      </div>
      <div class="metric-card">
        <span class="metric-label">修改成本</span>
        <span class="metric-value font-en">1<span class="stat-unit"> 块</span></span>
        <span class="metric-change up">无需全部重做</span>
      </div>
    </div>
  </div>
</section>
```

**也可以用大数字 + 进度条**：

```html
<div class="stats-row" style="margin-bottom:var(--sp-2xl);">
  <div class="stat-item">
    <div class="stat-num font-en">10x</div>
    <div class="stat-label">效率提升</div>
  </div>
  <div class="stat-item">
    <div class="stat-num font-en">95%</div>
    <div class="stat-label">同步精度</div>
  </div>
</div>

<div class="progress-list">
  <div class="progress-item">
    <div class="progress-label"><span>传统方案</span><span>6h</span></div>
    <div class="progress-track"><div class="progress-fill" style="width:100%;" data-color="rose"></div></div>
  </div>
  <div class="progress-item">
    <div class="progress-label"><span>t2v 方案</span><span>5min</span></div>
    <div class="progress-track"><div class="progress-fill" style="width:8%;" data-color="emerald"></div></div>
  </div>
</div>
```

---

### 4.8 对比页 — 前后 / 方案对比

```html
<section data-background-color="#0f0f1e">
  <div class="slide-header-minimal">
    <h2>方案对比</h2>
  </div>
  <div class="slide-content">
    <div class="compare-container">
      <div class="compare-before">
        <h4>传统方式</h4>
        <ul class="feature-list">
          <li>手动编写完整脚本</li>
          <li>录制全程语音</li>
          <li>手动制作 PPT</li>
          <li>手动匹配时间戳</li>
          <li>修改需全部重来</li>
        </ul>
      </div>
      <div class="compare-vs">VS</div>
      <div class="compare-after">
        <h4>t2v 方案</h4>
        <ul class="feature-list">
          <li><strong>分块口播稿</strong>，逐块编写</li>
          <li><strong>AI 语音合成</strong>，自动生成</li>
          <li><strong>智能幻灯片</strong>，自动设计</li>
          <li><strong>时间戳自动</strong>，精准同步</li>
          <li><strong>模块热替换</strong>，单块重做</li>
        </ul>
      </div>
    </div>
  </div>
</section>
```

**要点**：
- `.compare-before` 自带红色顶边，`.compare-after` 自带绿色顶边
- 用 `<strong>` 高亮"后"方案的优势关键词

---

### 4.9 引用/强调页 — 核心理念

适合在叙事中间插入一个"暂停"，让观众消化关键信息。

```html
<section data-background-gradient="linear-gradient(160deg, #0a0a1a 0%, #12122a 50%, #1a1040 100%)">
  <div class="slide-content" style="justify-content:center;align-items:center;">
    <div class="highlight-quote" style="max-width:750px;">
      分块处理的本质不是技术架构，而是思维方式的转变 ——
      将一个复杂的整体问题，分解为可独立优化的小单元。
    </div>
  </div>
</section>
```

---

### 4.10 时间线页

```html
<section data-background-color="#0f0f1e">
  <div class="slide-header-minimal">
    <h2>发展历程</h2>
  </div>
  <div class="slide-content">
    <div class="timeline">
      <div class="timeline-item">
        <h5>Phase 1</h5>
        <p>整体式方案<br>手动匹配时间戳</p>
      </div>
      <div class="timeline-item">
        <h5>Phase 2</h5>
        <p>引入分块架构<br>独立生成音频</p>
      </div>
      <div class="timeline-item">
        <h5>Phase 3</h5>
        <p>全自动流水线<br>一键生成视频</p>
      </div>
    </div>
  </div>
</section>
```

---

### 4.11 结尾页 — 简洁收场

```html
<section class="center" data-background-gradient="linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #a855f7 100%)">
  <div class="end-content">
    <h2>谢谢</h2>
    <p class="subtitle">准备好开始了吗</p>
  </div>
</section>
```

**要点**：
- 结尾页要极简。标题 + 一句话，不要堆内容
- 不要写"感谢观看"四个字 —— 太俗套。用更自然的收场语
- 不要在结尾页用 emoji

---

## 五、图标策略 —— 替代 Emoji

### 5.1 HTML 实体 / Unicode 符号

这些字符在所有浏览器中渲染一致，不会有 emoji 的"塑料感"：

| 用途 | 字符 | HTML 实体 | 效果 |
|------|------|-----------|------|
| 箭头 | &rarr; | `&rarr;` | 指向、流程 |
| 双箭头 | &rArr; | `&rArr;` | 强调方向 |
| 对勾 | &check; | `&check;` | 完成、正确 |
| 叉号 | &times; | `&times;` | 错误、关闭 |
| 加号圆 | &oplus; | `&oplus;` | 添加、扩展 |
| 圆点 | &bull; | `&bull;` | 列表标记 |
| 菱形 | &loz; | `&loz;` | 装饰、强调 |
| 星号 | &lowast; | `&lowast;` | 重点标记 |
| 竖线 | &vert; | `&vert;` | 分隔 |
| 破折号 | &mdash; | `&mdash;` | 说明 |

### 5.2 CSS 形状

用纯 CSS 制作简单图标（放在 `.card-icon` 中）：

```html
<!-- 渐变圆环 -->
<div class="card-icon" style="background:none;border:3px solid var(--c-accent-primary);border-radius:50%;"></div>

<!-- 渐变方块 -->
<div class="card-icon" style="background:var(--g-accent);border-radius:var(--radius-sm);width:20px;height:20px;margin:12px auto;"></div>
```

### 5.3 SVG 内联

对于复杂图标，使用内联 SVG（保持单色，宽高 24-32px）：

```html
<div class="card-icon" style="background:none;">
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
    <path d="M2 17l10 5 10-5"/>
    <path d="M2 12l10 5 10-5"/>
  </svg>
</div>
```

---

## 六、高级 CSS 技巧

### 6.1 装饰性光晕

在页面背景添加柔和的渐变光球，增加视觉深度：

```html
<section data-background-color="#0f0f1e" style="position:relative;overflow:hidden;">
  <div class="orb orb-indigo" style="width:350px;height:350px;top:-120px;right:-80px;"></div>
  <div class="orb orb-violet" style="width:250px;height:250px;bottom:-80px;left:10%;"></div>
  <!-- 页面内容 -->
</section>
```

颜色选项：`orb-indigo` `orb-violet` `orb-amber` `orb-emerald`

### 6.2 背景纹理

```html
<!-- 点阵纹理 -->
<section data-background-color="#0f0f1e" class="bg-dots">

<!-- 网格纹理 -->
<section data-background-color="#0f0f1e" class="bg-grid">
```

### 6.3 卡片发光效果

```html
<div class="card glass-card-accent pulse-glow">
  <!-- 内容 -->
</div>
```

### 6.4 代码展示

```html
<div class="code-block">
  <span class="keyword">node</span> templates/assemble.js output <span class="string">"我的演示"</span><br>
  <span class="comment">// 自动组装所有分块 → 输出完整视频</span>
</div>
```

---

## 七、不同场景的设计策略

### 7.1 教育/知识类

- 配色偏冷：Indigo + Cyan
- 多用分栏页（左文右图/图表）
- 多用竖向流程页展示方法论
- 数据用进度条可视化

### 7.2 商业/产品类

- 配色偏暖：Indigo + Amber
- 封面要有品牌感（`.slide-tag` + 大标题）
- 多用数据指标页（`.metric-grid`）
- 对比页展示竞争优势

### 7.3 技术/架构类

- 配色偏冷：Deep backgrounds + Cyan
- 多用架构图（`.arch-flow`）
- 代码块展示关键命令
- 分栏页展示"概念 + 实现"

### 7.4 叙事/故事类

- 配色柔和：交替使用 `--c-bg-primary` 和 `--c-bg-elevated`
- 多用大字焦点页制造节奏
- 引用页在转折处使用
- 留白更多，让内容呼吸

---

## 八、全流程设计检查清单

设计每一页时，按以下清单逐一检查：

### 文件规范
- [ ] 只有一个 `<section>` 元素
- [ ] 无 `<html>` `<head>` `<body>` 等外层标签
- [ ] 自定义样式使用 `chunkN-` 前缀类名

### 反 AI 味
- [ ] 本页没有使用 emoji 作为图标（或属于全演示中允许的 2-3 个之一）
- [ ] 本页布局与前一页不同
- [ ] 标题有具体信息量，不是空洞的"核心xxx"
- [ ] 没有大段 inline style（超过 3 行的样式应放入 `<style>` 块）

### 视觉质量
- [ ] 存在明确的视觉焦点（一个元素占 40%+ 视觉权重）
- [ ] 文字层级至少有 2 级明显差异（字号比 >= 1.3x）
- [ ] 使用了设计系统变量（`--c-xxx`、`--sp-xxx`）而非硬编码值
- [ ] 留白充足，内容不拥挤
- [ ] 背景色与前一页有差异（哪怕是细微的）

### 内容互补
- [ ] 幻灯片内容与口播稿互补，不是照搬口播稿文字
- [ ] 能用视觉展示的（图表、流程、对比），没有用纯文字

### 整体一致性
- [ ] 全演示使用了 >= 4 种不同布局
- [ ] 有至少一个"呼吸页"（大字焦点或引用页），制造叙事节奏
- [ ] 封面和结尾的视觉风格与内容页有明显区别

---

## 九、完整演示的推荐结构

以一个 6 页视频为例：

```
Slide 0 → 封面页（4.1）           背景: 深色渐变 + 光晕装饰
Slide 1 → 大字焦点页（4.2）       背景: var(--c-bg-deep)  — 点出问题/痛点
Slide 2 → 分栏页（4.3）           背景: var(--c-bg-primary) — 介绍解决方案
Slide 3 → 竖向流程页（4.5）       背景: var(--c-bg-elevated) + 点阵纹理
Slide 4 → 数据指标页（4.7）       背景: var(--c-bg-deep)  — 展示效果/优势
Slide 5 → 结尾页（4.11）          背景: 亮色渐变
```

**注意**：每两页之间，背景至少做细微变化。深/浅交替，或加/不加纹理。

---

## 十、从旧模板迁移

如果你之前用的是旧版框架（v1.0），以下是对照表：

| 旧写法 | 新写法 |
|--------|--------|
| `<span class="slide-icon">emoji</span>` | 使用 `.slide-header-minimal` 或 `.slide-tag` |
| `color: #667eea` | `color: var(--c-accent-primary)` |
| `color: #aaa` | `color: var(--c-text-tertiary)` |
| `background: rgba(255,255,255,0.05)` | 使用 `.glass-card` 类 |
| `border-radius: 12px` | `border-radius: var(--radius-lg)` |
| `gap: 16px` | `gap: var(--sp-md)` |
| `font-size: 2.2em; font-weight: 900; color: #667eea` | 使用 `.stat-num` 类（已内置渐变效果） |
| emoji 图标 | HTML 实体（`&check;` `&rarr;`）或 SVG |

---

## 附录：可用的预置 CSS 类速查

### 布局
| 类名 | 用途 |
|------|------|
| `.slide-header` | 页面标题栏（图标 + 标题） |
| `.slide-header-minimal` | 简约标题栏（左侧竖线） |
| `.slide-tag` | 英文小标签/分类 |
| `.slide-content` | 内容容器 |
| `.split-layout` | 1:1 分栏布局 |
| `.split-layout-wide` | 3:2 分栏布局 |
| `.center`（on section） | 居中布局 |

### 组件
| 类名 | 用途 |
|------|------|
| `.glass-card` | 毛玻璃卡片 |
| `.glass-card-accent` | 带强调色的毛玻璃卡片 |
| `.highlight-box` | 高亮内容框（带顶部渐变线） |
| `.highlight-quote` | 引用式高亮（左侧竖线） |
| `.card-grid` + `.card` | 卡片网格 |
| `.feature-list` | 圆点列表 |
| `.numbered-list` | 编号列表 |
| `.steps-flow` + `.step-item` | 横向流程 |
| `.steps-vertical` + `.step-v-item` | 竖向流程（时间线） |
| `.compare-container` | 前后对比 |
| `.stats-row` + `.stat-item` | 大数字统计 |
| `.metric-grid` + `.metric-card` | 指标仪表盘 |
| `.progress-list` + `.progress-item` | 进度条列表 |
| `.arch-flow` + `.arch-node` | 架构/流程图 |
| `.timeline` + `.timeline-item` | 时间线 |
| `.code-block` | 代码展示 |

### 装饰
| 类名 | 用途 |
|------|------|
| `.bg-dots` | 点阵背景纹理 |
| `.bg-grid` | 网格背景纹理 |
| `.orb` + `.orb-indigo/.orb-violet/.orb-amber/.orb-emerald` | 装饰性光晕 |
| `.text-gradient` | 渐变文字（主题色） |
| `.text-gradient-warm` | 渐变文字（暖色） |
| `.font-en` | 英文/数字字体 |
| `.font-mono` | 等宽字体 |

### 动画
| 类名 | 用途 |
|------|------|
| `.fade-in` | 从下方淡入 |
| `.fade-in-left` | 从左侧淡入 |
| `.scale-in` | 缩放淡入 |
| `.pulse-glow` | 脉动发光 |

### 卡片强调色
| 属性 | 颜色 |
|------|------|
| `data-accent="emerald"` | 绿色 |
| `data-accent="amber"` | 琥珀色 |
| `data-accent="rose"` | 玫瑰红 |
| `data-accent="cyan"` | 青色 |

### 进度条颜色
| 属性 | 颜色 |
|------|------|
| `data-color="emerald"` | 绿色 |
| `data-color="amber"` | 琥珀色 |
| `data-color="rose"` | 玫瑰红 |
| `data-color="cyan"` | 青色 |
