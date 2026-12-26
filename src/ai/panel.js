import { commands, get, profiles, history, remove, clear } from './storage.js';
import { $, button, busy, confirmAction, notify, scrollDown, showHistory, showTurn, showVideo } from './view.js';
import { current, snapshot, verify } from './connection.js';
import { run, threadKey, writeNote } from './run.js';

let meta, thread, request, models = [], polling = false, revision = 0;
const updates = new BroadcastChannel('sl-ai');
const options = hash => chrome.tabs.create({ url: chrome.runtime.getURL('src/ai/options.html#' + hash) });
$('settings').onclick = $('config').onclick = () => options('models');
$('edit').onclick = () => options('actions');
$('folder').onclick = () => options('folder');
$('close').onclick = () => $('library').close();
$('jump').onclick = () => { $('scroll').scrollTop = 0; };
$('stop').onclick = () => request?.abort();

async function configure(useDefault = false) {
  const value = $('models').value;
  models = await profiles();
  const preferred = await get('preferred');
  $('models').replaceChildren(...models.map(item => new Option(item.name + ' · ' + item.model, item.id)));
  if (models.length) {
    $('models').value = [useDefault ? preferred : value, preferred, models[0].id].find(id => models.some(p => p.id === id));
  } else $('models').add(new Option('尚未设置模型', ''));
  $('buttons').replaceChildren();
  for (const item of await commands()) {
    const node = button(item.name, () => {
      const extra = $('question').value.trim();
      return submit({ label: item.name, question: item.prompt + (extra ? '\n补充要求：' + extra : ''), extra }, true, true);
    }, '');
    node.title = item.prompt;
    $('buttons').append(node);
  }
  $('buttons').append(button('自定义', () => options('actions'), 'add'));
  const directory = await get('directory');
  $('storage').textContent = directory && await get('auto') ? '自动保存 · ' + (directory.name || 'SideLyric') : '仅存本机历史';
  $('tip').textContent = models.length ? '快捷指令会开启新对话，向所选模型发送视频标题、字幕和提示词，可能产生费用。' :
    '先配置模型，再点击指令。视频标题、字幕和提示词将发给所选模型，可能产生费用。';
  busy(!!request);
}
updates.onmessage = event => configure(event.data === 'models').catch(error => notify(error.message, true));

function render(next) {
  thread = next;
  $('messages').replaceChildren();
  const compatible = thread?.key === 'chat' || (thread?.key && thread.key === meta?.key);
  for (const turn of thread?.turns || []) {
    const latest = turn === thread.turns.at(-1);
    showTurn(turn, {
      seek: compatible && thread.key !== 'chat' ? seconds => verify(meta, seconds) : null,
      save: latest ? () => writeNote(next, true) : null,
      retry: latest && compatible ? () => {
        const { question, label, extra } = turn;
        return submit({ question, label, extra }, thread.key !== 'chat', false, true);
      } : null
    });
  }
  $('question').placeholder = thread ? '继续追问…' : '输入问题，或为快捷指令补充要求…';
  if (thread) scrollDown();
  else $('scroll').scrollTop = 0;
}

async function restore() {
  const seq = ++revision;
  const key = $('attach').checked ? meta?.key : 'chat';
  render(null);
  if (key) {
    const [latest] = await history(key);
    if (seq === revision && !request && latest) render(latest);
  }
}

async function sync() {
  if (polling) return;
  polling = true;
  try {
    const next = await current().catch(() => null);
    if (request) {
      if (request.video && (next?.token !== request.video.token || next?.tabId !== request.video.tabId)) {
        request.abort(new Error('视频或字幕已切换，已停止生成'));
        if ($('confirm').open) $('confirm').close();
      }
      return;
    }
    const changed = next?.tabId !== meta?.tabId || next?.videoId !== meta?.videoId || next?.key !== meta?.key;
    meta = next;
    showVideo(meta);
    if (changed && $('attach').checked) {
      if (thread) $('question').value = '';
      notify();
      await restore();
    }
  } finally { polling = false; }
}

async function submit(spec, attach, fresh, retry = false) {
  if (request) return;
  const profile = models.find(item => item.id === $('models').value);
  if (!profile?.key) {
    notify('请先在 AI 设置中填写模型与 API Key', true);
    return options('models');
  }
  if (!spec.question.trim()) { $('question').focus(); return; }
  const controller = new AbortController();
  request = controller;
  const signal = controller.signal;
  revision++;
  busy(true);
  const before = thread;
  const input = $('question').value;
  try {
    notify(attach ? '正在核对当前视频和字幕…' : '正在连接模型…');
    const video = attach ? await snapshot(meta, signal) : null;
    signal.throwIfAborted();
    controller.video = video;
    if (video) {
      const { cues, ...data } = video;
      meta = data;
      showVideo(meta);
    }
    if (!fresh && thread && thread.key !== threadKey(video)) throw new Error('这段历史与当前字幕不一致，请切回对应视频或新建对话');
    const prior = fresh ? null : retry ? { ...thread, id: crypto.randomUUID(), turns: thread.turns.slice(0, -1) } : thread;
    $('attach').checked = attach;
    render(prior);
    busy(true);
    const result = await run({ profile, video, previous: prior, spec, signal });
    if (!retry && $('question').value === input) {
      $('question').value = '';
      $('question').style.height = '';
    }
    render(result);
  } catch (error) {
    $('attach').checked = before ? before.key !== 'chat' : attach;
    render(before);
    notify(error.name === 'AbortError' ? '已停止，未保存未完成的回答' : error.message, error.name !== 'AbortError');
  } finally {
    request = null;
    busy(false);
    await sync();
  }
}

$('compose').onsubmit = event => {
  event.preventDefault();
  const question = $('question').value.trim();
  submit({ question, label: question }, $('attach').checked, false);
};
$('question').onkeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    if (!request) $('compose').requestSubmit();
  }
};
$('question').oninput = () => {
  $('question').style.height = 'auto';
  $('question').style.height = $('question').scrollHeight + 'px';
};
$('attach').onchange = async () => { notify(); await restore(); };
$('new').onclick = () => {
  revision++;
  render(null);
  notify();
  $('question').value = '';
  $('question').focus();
};

async function library() {
  showHistory(await history(), item => {
    revision++;
    $('library').close();
    $('attach').checked = item.key !== 'chat';
    render(item);
    if (item.key !== 'chat' && item.key !== meta?.key) notify('正在查看其他视频或字幕的历史。切回对应视频后可以追问。');
    else notify();
  }, async item => {
    if (!await confirmAction('删除这段对话？', '已导出的笔记文件将保留。', '删除')) return;
    await remove(item.id);
    if (thread?.id === item.id) render(null);
    await library();
  });
}
$('history').onclick = library;
$('clear').onclick = async () => {
  if (!await confirmAction('清空所有本机对话？', '历史和待补写记录将永久删除。已导出的文件将保留。', '清空')) return;
  await clear();
  render(null);
  $('library').close();
  notify('已清空插件内历史');
};
window.addEventListener('pagehide', () => request?.abort());
await configure();
await sync();
setInterval(sync, 900);
