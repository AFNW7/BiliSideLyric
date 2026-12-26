import test from 'node:test';
import assert from 'node:assert/strict';
import { formatSRT, formatText } from '../src/content/exporters.js';

const cues = [
  { from: 1.25, to: 3, content: '第一句' },
  { from: 3661.5, to: 3662.001, content: '第二句\n换行' }
];

test('字幕导出同时保留时间轴和多行文本', () => {
  assert.equal(formatSRT(cues), '1\n00:00:01,250 --> 00:00:03,000\n第一句\n\n2\n01:01:01,500 --> 01:01:02,001\n第二句\n换行\n');
  assert.equal(formatText(cues), '第一句\n第二句\n换行\n');
});
