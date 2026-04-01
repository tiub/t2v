const fs = require('fs');
const path = require('path');

/**
 * 解析 VTT 字幕文件，提取时间戳和文本
 */
function parseVTT(vttContent) {
  const lines = vttContent.split('\n');
  const segments = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();

    if (line.includes('-->')) {
      const [startStr, endStr] = line.split('-->').map(s => s.trim());
      const start = parseTime(startStr);
      const end = parseTime(endStr);

      let text = '';
      i++;
      while (i < lines.length && lines[i].trim() !== '' && !lines[i].includes('-->')) {
        text += (text ? ' ' : '') + lines[i].trim();
        i++;
      }

      segments.push({ start, end, text });
    } else {
      i++;
    }
  }

  return segments;
}

/**
 * 解析时间字符串为秒数
 * 支持格式: HH:MM:SS,mmm 或 MM:SS,mmm
 */
function parseTime(timeStr) {
  const match = timeStr.match(/(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/);
  if (match) {
    return parseInt(match[1]) * 3600 + parseInt(match[2]) * 60 + parseInt(match[3]) + parseInt(match[4]) / 1000;
  }

  const shortMatch = timeStr.match(/(\d{2}):(\d{2})[,.](\d{3})/);
  if (shortMatch) {
    return parseInt(shortMatch[1]) * 60 + parseInt(shortMatch[2]) + parseInt(shortMatch[3]) / 1000;
  }

  return 0;
}

/**
 * 获取 VTT 文件的总时长
 */
function getVTTDuration(vttContent) {
  const segments = parseVTT(vttContent);
  if (segments.length === 0) return 0;
  return segments[segments.length - 1].end;
}

module.exports = {
  parseVTT,
  parseTime,
  getVTTDuration
};
