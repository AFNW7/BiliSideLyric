import { complete, validate } from './client.js';
import { generate } from './prompts.js';
import { combineUsage } from './usage.js';
import { verify } from './connection.js';
import { save, get } from './storage.js';
import { archive } from './notes.js';
import { $, confirmAction, notify, scrollDown, showTurn } from './view.js';

export function threadKey(video) { return video?.key || 'chat'; }
function createThread(video, label) {
  const { title, bvid, videoId, page, href } = video || { title: '自由提问' };
  return { title, bvid, videoId, page, href, key: threadKey(video), label, id: crypto.randomUUID(), turns: [] };
}

export async function writeNote(thread, manual) {
  try {
    const file = await archive(thread, manual);
    notify('已保存到 ' + file);
  } catch (error) {
    notify('已保留本机历史。' + (error.name === 'Error' ? error.message : '写入失败，请检查目录并在设置中补写。'), true);
  }
}

/** 分段失败只重试本次请求，不重新发送前面已完成的片段。 */
export async function run({ profile, video, previous, spec, signal }) {
  validate(profile);
  const thread = previous && previous.key === threadKey(video) ? previous : createThread(video, spec.label);
  const turn = { ...spec, id: crypto.randomUUID(), model: profile.model, partial: video?.partial || false };
  const target = showTurn(turn);
  scrollDown();
  const stream = text => {
    const pane = $('scroll');
    const follow = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 65;
    target.append(text);
    if (follow) scrollDown();
  };
  const check = async () => {
    signal.throwIfAborted();
    await verify(video);
    signal.throwIfAborted();
  };
  const reports = [];
  const result = await generate({
    profile, question: spec.question, history: thread.turns, video,
    cached: video?.partial ? '' : thread.summary,
    confirm: count => confirmAction('长视频需要分段处理', '预计最多调用模型 ' + count +
      ' 次，可能产生多笔费用。将按时间顺序提炼后汇总，期间请保持侧栏与视频打开。', '开始处理'),
    call: async (messages, max, progress, final) => {
      while (true) {
        await check();
        notify(progress || '正在生成回答…');
        if (final) target.replaceChildren();
        try {
          return await complete(profile, messages, max, signal, final ? stream : undefined, usage => reports.push(usage));
        } catch (error) {
          signal.throwIfAborted();
          if (!progress || !await confirmAction(progress + ' 失败', error.message + '。重试可能产生额外费用。', '重试此段')) throw error;
        }
      }
    }
  });
  await check();
  turn.answer = result.answer;
  turn.cache = combineUsage(reports);
  turn.time = Date.now();
  turn.pending = !!await get('auto');
  signal.throwIfAborted();
  const next = { ...thread, updated: turn.time, turns: [...thread.turns, turn], summary: result.summary };
  try { await save(next); }
  catch {
    notify('本机存储失败，请先复制此次回答，再检查剩余空间。', true);
    return next;
  }
  if (turn.pending) await writeNote(next, false);
  else notify('已保留本机历史');
  return next;
}
