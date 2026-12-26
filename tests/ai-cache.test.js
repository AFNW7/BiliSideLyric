import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, transcript } from '../src/ai/prompts.js';
import { deepseek, defaultUsage, readAnswer } from '../src/ai/client.js';
import { cacheUsage, combineUsage } from '../src/ai/usage.js';

const video = { title: '课程', cues: [{ from: 5, content: '字幕正文' }] };
async function request(source, history, question, context = 64000) {
  let sent;
  await generate({ video: source, history, question, profile: { context },
    confirm: () => assert.fail('不应重新分段'),
    call: async messages => { sent = messages; return 'ok'; }
  });
  return sent;
}

test('多轮追问精确复用前一轮消息，首条用户消息只携带一次字幕，不回传统计', async () => {
  for (const source of [video, null]) {
    const history = [];
    let previous = [];
    for (let i = 1; i <= 8; i++) {
      const question = '问题' + i;
      const messages = await request(source, history, question);
      assert.deepEqual(messages.slice(0, previous.length), previous);
      assert.equal(messages.length, i * 2);
      assert.equal(messages[0].role, 'system');
      assert.equal(messages[1].role, 'user');
      assert.equal(messages[1].content.includes(transcript(video.cues)), !!source);
      assert.equal(JSON.stringify(messages).split('字幕正文').length - 1, source ? 1 : 0);
      assert.ok(messages.at(-1).content.endsWith('用户要求：\n' + question));
      assert.ok(!JSON.stringify(messages).includes('98765'));
      const answer = '回答' + i;
      history.push({ question, answer, cache: { hit: 98765 } });
      previous = [...messages, { role: 'assistant', content: answer }];
    }
  }
});

test('历史需要裁剪时保留同一份完整字幕和最近的问答，不修改原记录', async () => {
  const source = { ...video, cues: [{ from: 5, content: '甲'.repeat(1500) }] };
  const history = Array.from({ length: 12 }, (_, i) => ({ question: '提问' + i, answer: '复'.repeat(100) }));
  const before = structuredClone(history);
  const messages = await request(source, history, '后续', 4096);
  assert.ok(messages.length < history.length * 2);
  assert.ok(messages[1].content.includes(transcript(source.cues)));
  assert.ok(messages.at(-3).content.endsWith('提问11'));
  assert.equal(messages.at(-2).content, history.at(-1).answer);
  assert.deepEqual(history, before);
});

test('材料接近容量上限时不能静默丢掉整段对话', async () => {
  const source = { ...video, cues: [{ from: 0, content: '甲'.repeat(1700) }] };
  const history = [{ question: '第一问', answer: '答案'.repeat(70) }];
  const run = { profile: { context: 4096 }, video: source, question: '继续', history };
  const messages = [];
  await generate({ ...run, confirm: () => true, call: async m => { messages.push(m); return '笔记'; } });
  assert.match(messages.at(-1)[1].content, /第一问/);
  assert.equal(messages.at(-1).at(-2).content, history[0].answer);
  assert.equal(messages.at(-1).at(-1).content, '用户要求：\n继续');
});

test('DeepSeek 和 OpenAI 默认请求流式统计，其他主机默认不发送可选参数', () => {
  assert.equal(defaultUsage(deepseek.base), true);
  assert.equal(defaultUsage('https://api.openai.com/v1/chat/completions'), true);
  for (const base of ['', 'https://model.example.invalid', 'https://api.deepseek.com.example.invalid/v1']) {
    assert.equal(defaultUsage(base), false);
  }
});

test('流式响应在结束原因之后仍读取用量块，累计统计只记录一次', async () => {
  const parts = [
    { choices: [{ delta: { content: '答' } }], usage: null },
    { choices: [{ finish_reason: 'stop' }], usage: { prompt_cache_hit_tokens: 5, prompt_cache_miss_tokens: 5 } },
    { choices: [], usage: { prompt_cache_hit_tokens: 60, prompt_cache_miss_tokens: 20, prompt_tokens: 80 } }
  ];
  const stream = parts.map(part => 'data: ' + JSON.stringify(part) + '\n\n').join('');
  const reports = [];
  const answer = await readAnswer(new Response(stream + 'data: [DONE]'), () => {}, r => reports.push(r));
  assert.equal(answer, '答');
  assert.deepEqual(reports, [{ hit: 60, input: 80 }]);
});

test('兼容 JSON 响应的零命中，与统计缺失和无效数据分别处理', async () => {
  const read = async usage => {
    const response = Response.json({ choices: [{ message: { content: 'ok' } }], usage });
    const reports = [];
    assert.equal(await readAnswer(response, () => {}, r => reports.push(r)), 'ok');
    assert.equal(reports.length, 1);
    return reports[0];
  };
  assert.deepEqual(await read({ prompt_tokens: 1000, prompt_tokens_details: { cached_tokens: 0 } }), { hit: 0, input: 1000 });
  assert.deepEqual(await read({ prompt_cache_hit_tokens: 720, prompt_cache_miss_tokens: 80 }), { hit: 720, input: 800 });
  assert.equal(await read({ prompt_tokens: 300 }), null);
  assert.equal(await read(), null);
  for (const hit of [-1, 0.5, '2', 101, null]) assert.equal(cacheUsage({ prompt_cache_hit_tokens: hit, prompt_tokens: 100 }), null);
  assert.equal(cacheUsage({ prompt_cache_hit_tokens: 3, prompt_tokens: 100, prompt_cache_miss_tokens: 50 }), null);
  assert.equal(cacheUsage({ prompt_cache_hit_tokens: 0, prompt_cache_miss_tokens: 0 }), null);
});

test('分段调用的命中率按已报告的输入总量计算，失败和中断不计数', async () => {
  const reports = [{ hit: 0, input: 10 }, null, { hit: 90, input: 90 }];
  const data = { choices: [{ delta: { content: '未完成' } }], usage: { prompt_tokens: 100, prompt_cache_hit_tokens: 20 } };
  const partial = new Response('data: ' + JSON.stringify(data));
  await assert.rejects(readAnswer(partial, () => {}, r => reports.push(r)), /中断/);
  assert.deepEqual(combineUsage(reports), { hit: 90, input: 100, reported: 2, calls: 3 });
  assert.equal(combineUsage([null, null]), null);
});
