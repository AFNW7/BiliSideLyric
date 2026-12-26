import assert from 'node:assert/strict';

export const model = 'https://model.example.invalid';
const parts = ['### 操作流程\n', '- [00:00:00] **读取指令**\n', '- [00:00:05] 执行指令'];

export async function mockModel(context) {
  const api = { calls: [], slow: false, rejectOnce: false };
  await context.route(model + '/**', async route => {
    const req = route.request();
    assert.equal(req.url(), model + '/v1/chat/completions');
    assert.equal(req.headers().authorization, 'Bearer dummy-test-only');
    assert.ok(!req.headers().cookie);
    const body = req.postDataJSON();
    api.calls.push(body);
    if (api.rejectOnce) { api.rejectOnce = false; return route.fulfill({ status: 429, body: '' }); }
    if (api.slow) await new Promise(resolve => setTimeout(resolve, 2500));
    const packets = parts.map(content => ({ choices: [{ delta: { content } }] }));
    if (body.stream_options?.include_usage && !body.messages.at(-1).content.includes('普通问题')) {
      const hit = body.messages.length > 2 ? 1024 : 0;
      packets.push({ choices: [], usage: { prompt_cache_hit_tokens: hit, prompt_cache_miss_tokens: 1280 - hit } });
    }
    const stream = packets.map(data => 'data: ' + JSON.stringify(data) + '\n\n').join('');
    await route.fulfill({ contentType: 'text/event-stream', body: stream + 'data: [DONE]\n\n' }).catch(() => {});
  });
  return api;
}

export function checkFollowup(calls) {
  const current = calls.at(-1).messages;
  assert.deepEqual(current.slice(0, -1), [...calls.at(-2).messages, { role: 'assistant', content: parts.join('') }]);
  assert.equal(JSON.stringify(current).split('参考材料：').length, 2);
  assert.ok(!current.at(-1).content.includes('第一步读取指令'));
}
