import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cp, mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { model, mockModel, checkFollowup } from '../tests/fixtures/ai-model.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.SIDELYRIC_PLAYWRIGHT_PATH || 'playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const source = process.env.SIDELYRIC_EXTENSION_ROOT || root;
const temp = await mkdtemp(join(tmpdir(), 'sidelyric-ai-'));
const ext = join(temp, 'extension');
const output = join(root, 'test-results');
await mkdir(output, { recursive: true });
await mkdir(ext);
for (const dir of ['assets', 'src']) await cp(join(source, dir), join(ext, dir), { recursive: true });
const manifest = JSON.parse(await readFile(join(source, 'manifest.json'), 'utf8'));
manifest.host_permissions.push(model + '/*'); // 无头浏览器预先授予模拟域名，避免系统弹窗。
await writeFile(join(ext, 'manifest.json'), JSON.stringify(manifest));
const context = await chromium.launchPersistentContext(join(temp, 'profile'), {
  channel: 'msedge', headless: true, viewport: { width: 1280, height: 980 },
  args: ['--disable-extensions-except=' + ext, '--load-extension=' + ext, '--no-first-run']
});
context.setDefaultTimeout(8000);
const fixture = await readFile(join(root, 'tests/fixtures/player.html'), 'utf8');
const origin = 'https://www.bilibili.com';
const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
let empty = false;
const errors = [];
context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
await context.route(origin + '/**', route => route.fulfill({ contentType: 'text/html', body: fixture }));
await context.route('https://api.bilibili.com/**', route => {
  const url = new URL(route.request().url());
  const cid = Number(url.searchParams.get('cid')) || 279786;
  const data = url.pathname.endsWith('/view') ? {
    aid: 170001, bvid: 'BV17x411w7KC', title: '计算机组成原理', pages: [{ page: 1, cid: 279786 }, { page: 2, cid: 279787, part: '第二节' }]
  } : { cid, subtitle: { subtitles: empty ? [] : [{ id: 1, lan: 'ai-zh', lan_doc: 'AI 中文', subtitle_url: '//aisubtitle.hdslb.com/' + cid }] } };
  return route.fulfill({ headers, json: { code: 0, data } });
});
await context.route('https://*.hdslb.com/**', route => route.fulfill({ headers, json: { body: [
  { from: 0, to: 5, content: '第一步读取指令' }, { from: 5, to: 14, content: '第二步执行指令' }
] } }));
const api = await mockModel(context);
const { calls } = api;
let panel, options;
try {
  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
  const base = 'chrome-extension://' + new URL(worker.url()).hostname;
  const player = await context.newPage();
  const video = origin + '/video/BV17x411w7KC';
  await player.goto(video);
  await player.locator('#sidelyric-root .is-current').waitFor();
  await player.locator('#sidelyric-root [data-action="ai"]').click();
  for (let n = 0; n < 30; n++) {
    const open = await worker.evaluate(async () => (await chrome.runtime.getContexts({ contextTypes: ['SIDE_PANEL'] })).length);
    if (open) break;
    await player.waitForTimeout(100);
  }
  assert.ok(await worker.evaluate(async () => (await chrome.runtime.getContexts({ contextTypes: ['SIDE_PANEL'] }))
    .some(item => item.documentUrl.endsWith('/src/ai/panel.html'))));
  console.info('PASS 工具条真实点击打开 Edge 原生侧栏');
  const toggle = await player.getByRole('button', { name: '显示或隐藏歌词' }).boundingBox();
  const download = await player.getByRole('button', { name: '下载字幕' }).boundingBox();
  assert.ok(toggle.y < download.y && Math.abs(toggle.x - download.x) < 1);
  for (const type of ['SRT', 'TXT']) {
    await player.locator('[data-action="download"]').click();
    const pending = player.waitForEvent('download');
    await player.getByRole('menuitem', { name: new RegExp(type) }).click();
    const file = await pending;
    const body = await readFile(await file.path(), 'utf8');
    assert.equal(body.includes('-->'), type === 'SRT');
    assert.ok(body.includes('第二步执行指令'));
  }
  console.info('PASS 下载按钮位置及 SRT / TXT 内容');
  options = await context.newPage();
  await options.goto(base + '/src/ai/options.html');
  assert.ok(await options.locator('#includeUsage').isChecked());
  await options.locator('#base').fill(model + '/v1');
  assert.ok(!await options.locator('#includeUsage').isChecked());
  await options.locator('#key').fill('dummy-test-only');
  await options.locator('#test').click();
  await options.locator('#notice').filter({ hasText: '连接成功' }).waitFor();
  assert.equal(calls[0].stream_options, undefined);
  await options.locator('#includeUsage').check();
  await options.getByText('保存模型', { exact: true }).click();
  await options.locator('#notice').filter({ hasText: '模型已保存' }).waitFor();
  await options.evaluate(() => {
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('学习笔记', { create: true });
  });
  await options.locator('#choose').click();
  await options.locator('#auto').check();
  await options.locator('#label').fill('自定义测试');
  await options.locator('#prompt').fill('只回答主要步骤');
  await options.locator('#submit').click();
  await options.locator('#list').getByText('自定义测试').waitFor();
  await options.screenshot({ path: join(output, 'ai-options.png'), fullPage: true });
  console.info('PASS 兼容接口、测试连接、保存配置、目录开关及自定义按钮');
  panel = await context.newPage();
  await panel.setViewportSize({ width: 390, height: 940 });
  await panel.goto(base + '/src/ai/panel.html');
  await player.bringToFront();
  const ready = () => panel.locator('#status').filter({ hasText: '字幕已连接' }).waitFor();
  await ready();
  await panel.screenshot({ path: join(output, 'ai-ready.png') });
  assert.equal(calls.length, 1);
  await panel.locator('#question').fill('附上时间点');
  await panel.getByText('总结流程', { exact: true }).click();
  await panel.locator('#feedback').filter({ hasText: '已保存到' }).waitFor();
  const prompt = calls.at(-1).messages.at(-1).content;
  for (const word of ['计算机组成原理', '操作', '[00:00:05] 第二步执行指令', '附上时间点']) assert.ok(prompt.includes(word));
  assert.equal(await panel.locator('.seek').count(), 2);
  assert.deepEqual(calls.at(-1).stream_options, { include_usage: true });
  assert.match(await panel.locator('.cache summary').innerText(), /缓存命中 0%/);
  await panel.screenshot({ path: join(output, 'ai-panel.png') });
  await panel.locator('.seek').last().click();
  await player.waitForFunction(() => document.querySelector('#bilibili-player video').currentTime === 5);
  const readNote = () => options.evaluate(async () => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('学习笔记');
    const folder = await (await root.getDirectoryHandle('SideLyric')).getDirectoryHandle('计算机组成原理_BV17x411w7KC');
    for await (const file of folder.values()) return (await file.getFile()).text();
  });
  assert.ok((await readNote()).includes('执行指令'));
  await options.evaluate(async () => {
    const root = await window.showDirectoryPicker();
    const folder = await (await root.getDirectoryHandle('SideLyric')).getDirectoryHandle('计算机组成原理_BV17x411w7KC');
    for await (const file of folder.values()) {
      const text = await (await file.getFile()).text();
      const writable = await file.createWritable();
      await writable.write(text + '手工修改的内容');
      await writable.close();
    }
  });
  await panel.locator('#question').fill('解释第二步');
  await panel.locator('#send').click();
  await panel.locator('article:nth-child(2) .tools').waitFor();
  checkFollowup(calls);
  const cache = panel.locator('article:nth-child(2) .cache');
  await cache.locator('summary').click();
  assert.match(await cache.innerText(), /缓存命中 80% · 输入 1,280 Token[\s\S]+命中 1,024 · 未命中 256/);
  await panel.screenshot({ path: join(output, 'ai-cache.png') });
  assert.ok((await readNote()).includes('解释第二步'));
  const note = await readNote();
  assert.ok(note.includes('手工修改的内容'));
  await panel.getByText('保存笔记', { exact: true }).click();
  await panel.waitForTimeout(150);
  assert.equal(await readNote(), note);
  await options.locator('#auto').uncheck();
  await panel.locator('#storage').filter({ hasText: '仅存本机历史' }).waitFor();
  await panel.locator('#question').fill('这条先不要保存');
  await panel.locator('#send').click();
  await panel.locator('article:nth-child(3) .tools').waitFor();
  checkFollowup(calls);
  assert.equal(await readNote(), note);
  await panel.getByText('保存笔记', { exact: true }).click();
  await panel.locator('#feedback').filter({ hasText: '已保存到' }).waitFor();
  assert.ok((await readNote()).includes('这条先不要保存'));
  console.info('PASS 一键携带字幕、回答排版、连续追问、Markdown 追加归档');
  await panel.reload();
  await ready();
  await panel.locator('article:nth-child(2) .tools').waitFor();
  assert.match(await cache.innerText(), /缓存命中 80%/);
  console.info('PASS 三轮请求前缀一致、缓存命中统计、展开详情及重开恢复');
  await panel.getByText('自定义测试', { exact: true }).click();
  await panel.locator('.bubble').filter({ hasText: '自定义测试' }).waitFor();
  await panel.locator('article .tools').waitFor();
  assert.equal(calls.at(-1).messages.length, 2);
  assert.ok(calls.at(-1).messages.at(-1).content.includes('只回答主要步骤'));
  api.slow = true;
  await panel.locator('#buttons button').first().click();
  await panel.locator('#stop').waitFor();
  await panel.locator('#stop').click();
  await panel.locator('#feedback').filter({ hasText: '已停止' }).waitFor();
  const delayed = calls.length;
  await panel.locator('#buttons button').first().click();
  for (let n = 0; n < 40 && calls.length === delayed; n++) await panel.waitForTimeout(50);
  assert.equal(calls.length, delayed + 1);
  console.info('PASS 重开恢复、独立自定义指令及中止生成');
  empty = true;
  await player.goto(video + '?p=2');
  await panel.locator('#part').filter({ hasText: 'P2' }).waitFor();
  api.slow = false;
  assert.equal(await panel.locator('article').count(), 0);
  const before = calls.length;
  await panel.locator('#buttons button').first().click();
  await panel.locator('#feedback').filter({ hasText: '暂无可核实的字幕' }).waitFor();
  assert.equal(calls.length, before);
  await panel.locator('#attach').uncheck();
  await panel.locator('#question').fill('普通问题');
  await panel.locator('#send').click();
  await panel.locator('article .tools').waitFor();
  assert.ok(!JSON.stringify(calls.at(-1)).includes('第一步读取指令'));
  assert.equal(await panel.locator('.cache').count(), 0);
  console.info('PASS 换 P 隔离、空字幕阻断、纯文本提问');
  await panel.locator('#history').click();
  await panel.locator('#records .row').first().waitFor();
  assert.equal(await panel.locator('#records .row').count(), 3);
  await panel.locator('#clear').click();
  await panel.locator('#accept').click();
  await panel.locator('#library').waitFor({ state: 'hidden' });
  await panel.locator('#history').click();
  await panel.getByText('暂时没有对话记录').waitFor();
  assert.equal(await readNote().then(t => t.includes('手工修改的内容')), true);
  console.info('PASS 删除历史不删除文件，关闭自动保存后仍能手动保存');
  await panel.locator('#close').click();
  await options.locator('#context').fill('4096');
  await options.getByText('保存模型', { exact: true }).click();
  await options.locator('#notice').filter({ hasText: '模型已保存' }).waitFor();
  const longText = Array.from({ length: 350 }, (_, i) => '[' + String(Math.floor(i / 60)).padStart(2, '0') +
    ':' + String(i % 60).padStart(2, '0') + '.00]重点内容第' + i + '句').join('\n');
  await player.locator('#sidelyric-root .sl-file').setInputFiles({
    name: '课程测试.lrc', mimeType: 'text/plain', buffer: Buffer.from(longText)
  });
  await ready();
  const prior = calls.length;
  await panel.locator('#buttons button').first().click();
  await panel.locator('#confirmTitle').filter({ hasText: '分段处理' }).waitFor();
  assert.equal(calls.length, prior);
  await panel.locator('#confirm [value="cancel"]').click();
  await panel.locator('#feedback').filter({ hasText: '已停止' }).waitFor();
  assert.equal(calls.length, prior);
  api.rejectOnce = true;
  await panel.locator('#buttons button').first().click();
  await panel.locator('#accept').click();
  await panel.locator('#accept').filter({ hasText: '重试此段' }).click();
  await panel.locator('article .tools').waitFor();
  assert.deepEqual(calls[prior], calls[prior + 1]);
  assert.ok(calls.length > prior + 3);
  assert.ok(calls.at(-1).messages.at(-1).content.includes('合并去重'));
  const successes = calls.length - prior - 1;
  assert.ok((await panel.locator('.cache').textContent()).includes(successes + ' / ' + successes + ' 次成功请求'));
  await panel.locator('#question').fill('重点内容');
  await panel.locator('#send').click();
  await panel.locator('article:nth-child(2) .tools').waitFor();
  assert.equal(calls.length, prior + successes + 2);
  checkFollowup(calls);
  assert.match(calls.at(-1).messages.at(-1).content, /相关原文/);
  console.info('PASS 本地导入长视频，取消零调用、分段失败重试、最终汇总');
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(errors, await panel?.locator('body').innerText(), await options?.locator('#notice').textContent());
  throw error;
} finally {
  await context.close();
  await rm(temp, { recursive: true, force: true, maxRetries: 3 });
}
