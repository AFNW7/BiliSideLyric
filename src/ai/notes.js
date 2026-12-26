import { get, history, save } from './storage.js';

const safe = text => String(text).replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50).replace(/[. ]+$/, '') || '未命名';

export function names(thread) {
  const { title, bvid, videoId, page, label, id } = thread;
  return {
    folder: videoId ? safe(title.split(' · ')[0]) + '_' + safe(bvid || videoId.split(':')[0]) : '自由提问',
    file: (page ? 'P' + String(page).padStart(2, '0') + '-' : '') +
      safe(label) + '-' + id.slice(0, 8) + '.md'
  };
}

export function markdown(thread, turn) {
  return [
    '## ' + turn.label.replace(/[\r\n]+/g, ' ') + ' · ' + new Date(turn.time).toLocaleString('zh-CN'),
    '模型：' + turn.model + (turn.partial ? ' · 仅已采集字幕' : ''),
    '**提问**\n\n' + turn.question, '**回答**\n\n' + turn.answer, '<!-- sidelyric:' + turn.id + ' -->'
  ].join('\n\n') + '\n\n';
}

/** 只在文件末尾追加。已写入的轮次通过标记去重，保留手工编辑。 */
export async function appendNote(root, thread, turns) {
  const { folder, file } = names(thread);
  const base = await root.getDirectoryHandle('SideLyric', { create: true });
  const dir = await base.getDirectoryHandle(folder, { create: true });
  const handle = await dir.getFileHandle(file, { create: true });
  const previous = await handle.getFile();
  const existing = await previous.text();
  const missing = turns.filter(turn => !existing.includes('<!-- sidelyric:' + turn.id + ' -->'));
  if (missing.length) {
    const title = '# ' + thread.title.replace(/[\r\n]+/g, ' ') + '\n\n';
    const link = thread.href ? '[打开原视频](' + thread.href + ')\n\n' : '';
    const content = (previous.size ? '\n\n' : title + link) + missing.map(turn => markdown(thread, turn)).join('');
    const writable = await handle.createWritable({ keepExistingData: true });
    try {
      await writable.seek(previous.size);
      await writable.write(content);
      await writable.close();
    } catch (error) { await writable.abort().catch(() => {}); throw error; }
  }
  return 'SideLyric/' + folder + '/' + file;
}

export async function archive(thread, all = false) {
  const root = await get('directory');
  if (!root) throw new Error('请在 AI 设置中选择笔记目录');
  if (await root.queryPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('请在 AI 设置中重新授权目录并补写笔记');
  return navigator.locks.request('note-' + thread.id, async () => {
    const turns = thread.turns.filter(turn => all || turn.pending);
    const path = await appendNote(root, thread, turns);
    for (const turn of turns) turn.pending = false;
    await save(thread);
    return path;
  });
}

export async function flushPending() {
  let count = 0;
  for (const thread of await history()) {
    if (thread.turns.some(item => item.pending)) { await archive(thread); count++; }
  }
  return count;
}
