export const $ = id => document.getElementById(id);

export function notify(message = '', error = false) {
  $('feedback').textContent = message;
  $('feedback').classList.toggle('error', error);
  $('feedback').hidden = !message;
}
export function button(text, click, style = 'plain') {
  const node = document.createElement('button');
  node.className = style;
  node.textContent = text;
  node.onclick = async () => {
    try { await click(); } catch (error) { notify(error.message, true); }
  };
  return node;
}
export function confirmAction(title, detail, accept) {
  const dialog = $('confirm');
  $('confirmTitle').textContent = title;
  $('detail').textContent = detail;
  $('accept').textContent = accept;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(resolve => { dialog.onclose = () => resolve(dialog.returnValue === 'ok'); });
}

export function showVideo(meta) {
  $('title').textContent = meta?.title || '在 B 站打开一个视频';
  $('title').title = $('title').textContent;
  $('status').textContent = !meta ? '未连接播放器' : meta.key ? '字幕已连接' : '等待字幕';
  $('part').textContent = meta?.page ? 'P' + meta.page : '';
  $('source').textContent = meta?.key ? meta.source + ' · ' + meta.count + ' 句' + (meta.partial ? ' · 仅已采集片段' : '') :
    meta?.message || '可先设置模型，或取消携带字幕后提问。';
}

export function busy(active) {
  for (const selector of ['#buttons button:not(.add)', '#models', '#history', '#new', '#attach', '#messages .tools button']) {
    for (const element of document.querySelectorAll(selector)) element.disabled = active;
  }
  $('send').hidden = active;
  $('stop').hidden = !active;
}

export function scrollDown() {
  $('scroll').scrollTop = $('scroll').scrollHeight;
}

function element(name, text, style = '') {
  const node = document.createElement(name);
  node.textContent = text;
  node.className = style;
  return node;
}

/** 只构造白名单节点。模型输出中的 HTML、图片链接和事件属性始终作为文本。 */
export function markdown(target, text, seek) {
  const frag = document.createDocumentFragment();
  let pre = null;
  for (let line of text.split(/\r?\n/)) {
    if (line.startsWith('```')) {
      if (pre) pre = null;
      else { pre = element('pre', ''); frag.append(pre); }
      continue;
    }
    if (pre) { pre.append(line + '\n'); continue; }
    const heading = /^#{1,6}\s+/.test(line);
    const item = /^\s*[-*]\s+/.test(line);
    line = line.replace(/^#{1,6}\s+/, '').replace(/^\s*[-*]\s+/, '• ');
    const block = element(heading ? 'h3' : 'div', line ? '' : '\u200b', item ? 'item' : '');
    const pattern = /\*\*([^*]+)\*\*|`([^`]+)`|\[?(?<!\d)(?:(\d{1,3}):)?(\d{1,3}):([0-5]\d)(?!\d)\]?/g;
    let offset = 0;
    for (const match of line.matchAll(pattern)) {
      block.append(line.slice(offset, match.index));
      if (match[1] || match[2]) block.append(element(match[1] ? 'strong' : 'code', match[1] || match[2]));
      else if (seek) {
        const seconds = Number(match[3] || 0) * 3600 + Number(match[4]) * 60 + Number(match[5]);
        block.append(button(match[0], () => seek(seconds), 'seek'));
      } else block.append(match[0]);
      offset = match.index + match[0].length;
    }
    block.append(line.slice(offset));
    frag.append(block);
  }
  target.replaceChildren(frag);
}

const tokens = new Intl.NumberFormat('zh-CN').format;
const percentage = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 }).format;

function cacheDetails({ hit, input, reported, calls }) {
  const percent = percentage(hit / input);
  const details = element('details', '', 'cache');
  const scope = reported < calls ? '（部分请求）' : '';
  const summary = element('summary', '缓存命中 ' + percent + scope + ' · 输入 ' + tokens(input) + ' Token');
  const counts = '命中 ' + tokens(hit) + ' · 未命中 ' + tokens(input - hit) + ' Token';
  const source = calls > 1 ? '已统计 ' + reported + ' / ' + calls + ' 次成功请求，按输入量合计。' : '';
  details.append(summary, element('div', counts), element('div', source + '仅计服务商返回的输入统计，实际费用以账单为准。'));
  return details;
}

export function showTurn(turn, { seek, save, retry } = {}) {
  const article = document.createElement('article');
  const bubble = element('div', turn.label + (turn.extra ? '\n' + turn.extra : ''), 'bubble');
  bubble.title = turn.question;
  const header = element('div', '✦  旁白 AI', 'row');
  header.append(element('small', turn.model));
  const answer = element('div', '', 'answer');
  article.append(bubble, header, answer);
  if (turn.answer) {
    markdown(answer, turn.answer, seek);
    if (turn.cache) article.append(cacheDetails(turn.cache));
    const actions = element('div', '', 'tools');
    actions.append(button('复制', async () => { await navigator.clipboard.writeText(turn.answer); notify('已复制回答'); }));
    if (save) actions.append(button('保存笔记', save));
    if (retry) actions.append(button('重新生成', retry));
    article.append(actions);
  }
  $('messages').append(article);
  return answer;
}

export function showHistory(items, open, del) {
  $('records').replaceChildren();
  if (!items.length) $('records').append(element('p', '暂时没有对话记录'));
  for (const thread of items) {
    const row = element('div', '', 'row');
    const label = button(thread.title + ' · ' + thread.label.slice(0, 60), () => open(thread));
    label.append(element('small', new Date(thread.updated).toLocaleString('zh-CN') + ' · ' + thread.turns.length + ' 轮'));
    row.append(label, button('删除', () => del(thread), 'danger'));
    $('records').append(row);
  }
  if (!$('library').open) $('library').showModal();
}
