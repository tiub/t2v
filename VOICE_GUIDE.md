# Voice Guide

`t2v` uses `edge-tts` for speech generation. You can pass:

- A full Edge TTS voice name, for example `zh-CN-YunxiNeural`
- A Chinese alias, for example `云希`
- A short alias, for example `yunxi`

## Quick Start

Generate one chunk with a chosen voice:

```bash
node templates/generate-chunk-audio.js output/chunks/chunk_0/narration.txt output/chunks/chunk_0 云希
```

List available voices:

```bash
node templates/generate-chunk-audio.js --list-voices
node templates/generate-chunk-audio.js --list-voices zh-CN
node templates/generate-chunk-audio.js --list-aliases
```

## Batch Preview

Preview a filtered group of voices with the same text:

```bash
node templates/generate-chunk-audio.js --preview-voices zh-CN "这是一段试听文案，用来比较不同音色的表现。" output/voice-previews/zh-cn
```

If you omit the filter, it defaults to `zh-CN`:

```bash
node templates/generate-chunk-audio.js --preview-voices "这是一段试听文案，用来比较不同音色的表现。"
```

Preview Cantonese voices:

```bash
node templates/generate-chunk-audio.js --preview-voices zh-HK "呢段系试听文案，用嚟比较唔同音色。" output/voice-previews/zh-hk
```

Generate one flat folder with one mp3 per voice:

```bash
node templates/generate-voice-auditions.js --filter zh- --output-dir output/voice-auditions/zh-all
```

Generate every available Edge TTS voice:

```bash
node templates/generate-voice-auditions.js --all --output-dir output/voice-auditions/all
```

This script writes files like:

- `zh-CN-XiaoxiaoNeural.mp3`
- `zh-CN-YunxiNeural.mp3`
- `zh-HK-WanLungNeural.mp3`

And also writes:

- `output/voice-auditions/zh-all/README.md`

After generation, open:

- `output/voice-previews/<folder>/preview-index.md`

Each preview folder contains:

- One subfolder per voice
- `audio.mp3`
- `audio.vtt`
- A root `preview-index.md` file with voice names, aliases, and links

For the flat-folder audition script:

- All mp3 files are placed directly in one folder
- A root `README.md` file lists voice metadata and links
- This is better for manual click-through comparison

## Recommended Chinese Voices

| Alias | Short | Voice | Region | Style |
|---|---|---|---|---|
| 晓晓 | xiaoxiao | zh-CN-XiaoxiaoNeural | 普通话 | 温柔知性 |
| 晓伊 | xiaoyi | zh-CN-XiaoyiNeural | 普通话 | 年轻活力 |
| 云健 | yunjian | zh-CN-YunjianNeural | 普通话 | 成熟稳重 |
| 云希 | yunxi | zh-CN-YunxiNeural | 普通话 | 专业明亮 |
| 云夏 | yunxia | zh-CN-YunxiaNeural | 普通话 | 卡通轻快 |
| 云扬 | yunyang | zh-CN-YunyangNeural | 普通话 | 新闻播报 |
| 小北 | xiaobei | zh-CN-liaoning-XiaobeiNeural | 辽宁话 | 方言幽默 |
| 小妮 | xiaoni | zh-CN-shaanxi-XiaoniNeural | 陕西话 | 方言明快 |
| 台湾小陈 | hsiaochen | zh-TW-HsiaoChenNeural | 繁中 | 自然温和 |
| 台湾小雨 | hsiaoyu | zh-TW-HsiaoYuNeural | 繁中 | 轻快年轻 |
| 台湾云哲 | yunjhe | zh-TW-YunJheNeural | 繁中 | 自然稳重 |
| 香港惠佳 | hiugaai | zh-HK-HiuGaaiNeural | 粤语 | 明亮友好 |
| 香港惠雯 | hiumaan | zh-HK-HiuMaanNeural | 粤语 | 自然亲和 |
| 香港云龙 | wanlung | zh-HK-WanLungNeural | 粤语 | 稳健正式 |

## How To Choose

For educational / knowledge videos:

- Prefer `晓晓`, `云希`, `台湾小陈`

For business / product explainers:

- Prefer `云希`, `云健`, `云扬`

For news / serious narration:

- Prefer `云扬`, `云健`, `香港云龙`

For casual / lively / younger tone:

- Prefer `晓伊`, `云夏`, `台湾小雨`

For dialect flavor:

- Prefer `小北`, `小妮`, or the `zh-HK-*` Cantonese voices

## Practical Advice

- Keep one voice for the whole video unless you intentionally need role switching.
- Use the same preview text when comparing voices.
- Choose the voice after previewing 3-8 candidates, not by name only.
- If the script is technical, prioritize clarity over personality.

## Pause And Tone

With the current `edge-tts` pipeline, you can influence expression in two ways:

1. Text punctuation
- `，` for short pauses
- `。` for sentence-ending pauses
- `……` for longer hesitation / dramatic pause
- `？` for rising question tone
- `！` for stronger ending emphasis

2. Global voice parameters
- `--rate`
- `--pitch`
- `--volume`

The flat audition script already uses one fixed sample text that contains:

- short pauses
- a longer pause
- a question
- an exclamation ending

So users can compare not just timbre, but also how each voice handles pause and tone.

## Tuning Tips For This Project

### Effective

Punctuation is effective for coarse pause and tone control:

- `，` short pause
- `。` normal sentence pause
- `……` longer hesitation / dramatic pause
- `？` rising question tone
- `！` stronger emphasis

Global parameters are also effective:

- `--rate`
- `--pitch`
- `--volume`

These are suitable for coarse tuning, not frame-accurate prosody control.

### Partially Effective

Pronunciation optimization is often useful, but should be done carefully:

- For polyphonic Chinese characters, prefer rewriting the sentence to make pronunciation unambiguous.
- For foreign words, compare original English vs Chinese transliteration and keep the one that sounds more natural.
- For product names and proper nouns, always run a quick preview before final generation.

Adding pinyin directly into the text is not reliably recommended for this pipeline. It may help in some cases, but it can also sound unnatural or be read in an unexpected way.

### Not Reliably Effective In The Current Pipeline

Emotion tags such as:

- `【高兴】`
- `【悲伤】`
- `【愤怒】`
- `【疑惑】`

are not natively interpreted by the current `edge-tts` plain-text workflow.

In this project, they are likely to:

- be read literally
- reduce naturalness
- or simply not create the intended emotional style

If you want stronger emotion in the current pipeline, use:

- better voice selection
- punctuation
- shorter sentence rhythm
- word choice that implies mood
- `rate / pitch / volume` tuning

### Important Limitation

This project currently uses `edge-tts` CLI plain text input. It does not use a custom SSML pipeline for style tags, breaks, or emotional speaking styles.

So:

- rough pause control: yes
- rough tone shaping: yes
- precise emotional style tags: no
- precise pause timing like `500ms`: no
