import test from 'node:test';
import assert from 'node:assert/strict';
import { access, endpoint, readAnswer, validate, deepseek } from '../src/ai/client.js';
import { estimate, generate, stamp, splitTranscript, transcript } from '../src/ai/prompts.js';
import { names, markdown } from '../src/ai/notes.js';

test('模型接口仅允许 HTTPS，保留版本路径并只申请所选站点', () => {
  for (const base of ['http://invalid', 'https://user:pw@example.org', 'file:///s', 'https://*.invalid', 'https://example.org/?key=test']) {
    assert.throws(() => endpoint(base));
  }
  const url = 'https://example.org/v1/chat/completions';
  for (const base of [url, url + '/', 'https://example.org/v1/']) assert.equal(endpoint(base).href, url);
  assert.deepEqual(access(url), { origins: ['https://example.org/*'] });
  assert.throws(() => validate({ ...deepseek, key: '' }));
  assert.throws(() => validate({ ...deepseek, key: 'fake', context: 10 }));
  validate({ ...deepseek, key: 'fake' });
});

test('流式回答支持任意 UTF-8 分包、心跳、推理字段和结束标记', async () => {
  const bytes = new TextEncoder().encode(': ping\r\ndata: {"choices":[{"delta":{"reasoning_content":"隐藏"}}]}\n\n' +
    'data: {"choices":[{"delta":{"content":"回答"}}]}\r\n\r\ndata: [DONE]');
  const response = new Response(new ReadableStream({
    start(c) { for (const byte of bytes) c.enqueue(Uint8Array.of(byte)); c.close(); }
  }));
  const received = [];
  assert.equal(await readAnswer(response, part => received.push(part)), '回答');
  assert.deepEqual(received, ['回答']);
});

test('非流式兼容响应与中断、超限、空回答', async () => {
  const answer = { choices: [{ message: { content: '成功' } }] };
  assert.equal(await readAnswer(Response.json(answer), () => {}), '成功');
  await assert.rejects(readAnswer(new Response('data: {"choices":[]}\n'), () => {}), /中断/);
  await assert.rejects(readAnswer(Response.json({ choices: [] }), () => {}), /没有收到/);
  await assert.rejects(readAnswer(Response.json({ choices: [{ finish_reason: 'length' }] }), () => {}), /长度限制/);
});

const video = { title: '当前视频', cues: [{ from: 3661.99, content: '字幕\n正文' }] };
const base = { profile: { context: 4096 }, video, question: '解释第二步', history: [{ question: '步骤？', answer: '第一步，第二步。' }] };
test('普通总结保留时间戳、完整标题与最近问答，采集片段有明确标记', async () => {
  assert.equal(stamp(3661.99), '01:01:01');
  assert.equal(transcript(video.cues), '[01:01:01] 字幕 正文');
  const result = await generate({ ...base, video: { ...video, partial: true }, call: async messages => {
    assert.deepEqual(messages.map(m => m.role), ['system', 'user', 'assistant', 'user']);
    assert.match(messages[1].content, /当前视频[\s\S]+仅含已采集片段[\s\S]+字幕 正文[\s\S]+步骤？/);
    assert.equal(messages.at(-1).content, '用户要求：\n解释第二步');
    return '回答';
  } });
  assert.equal(result.answer, '回答');
});

test('超长单句不丢字，正常字幕不跨句截断', () => {
  const long = '内容🌳'.repeat(500);
  const parts = splitTranscript('[00:00:01] ' + long, 300);
  assert.ok(parts.every(s => estimate(s) <= 300 && s.startsWith('[00:00:01] ')));
  assert.equal(parts.flatMap(s => s.split('\n')).map(s => s.slice(11)).join(''), long);
  const lines = Array.from({ length: 400 }, (_, i) => '[' + stamp(i) + '] 文字').join('\n');
  assert.equal(splitTranscript(lines, 500).join('\n'), lines);
});

test('长视频取消零请求，确认后分段合并并在追问时复用笔记', async () => {
  const long = { ...video, cues: Array.from({ length: 1200 }, (_, i) => ({ from: i, content: '第二步操作流程和要点' + i })) };
  let calls = 0, count = 0, final;
  const run = { ...base, video: long, call: async (m, max, progress) => {
    calls++;
    if (!progress) final = m;
    return progress ? '片段' + calls : '最终结果';
  } };
  await assert.rejects(generate({ ...run, confirm: () => false }), { name: 'AbortError' });
  assert.equal(calls, 0);
  const result = await generate({ ...run, confirm: n => { count = n; return true; } });
  assert.ok(calls > 2 && calls <= count);
  assert.equal(result.answer, '最终结果');
  assert.match(result.summary, /片段1\n片段2/);
  const history = [...base.history, { question: run.question, answer: result.answer }];
  await generate({ ...run, history, question: '操作流程', cached: result.summary, call: async messages => {
    assert.deepEqual(messages.slice(0, final.length), final);
    assert.ok(messages[1].content.includes(result.summary));
    assert.match(messages.at(-1).content, /相关原文[\s\S]+操作流程/);
    assert.ok(!messages.at(-1).content.includes(result.summary));
    return '追问结果';
  } });
});

test('Markdown 文件名按视频和分 P 隔离，并保留来源与完整问答', () => {
  const thread = { title: '计算机/基础 · 示例', bvid: 'BV1234', videoId: '123:456', page: 2, label: '整理:重点', id: '123456789' };
  assert.deepEqual(names(thread), { folder: '计算机 基础_BV1234', file: 'P02-整理 重点-12345678.md' });
  const md = markdown(thread, { id: 'turn', question: '具体要求', answer: '回答', label: '总结', model: 'demo', partial: true, time: 1000 });
  assert.match(md, /demo · 仅已采集字幕[\s\S]+具体要求[\s\S]+回答[\s\S]+sidelyric:turn/);
});
