import { get, set, profiles, saveProfiles, commands } from './storage.js';
import { deepseek, validate, access, complete, endpoint, defaultUsage } from './client.js';
import { defaults } from './prompts.js';
import { flushPending } from './notes.js';

const $ = id => document.getElementById(id);
const updates = new BroadcastChannel('sl-ai');
let noticeTimer;
function tell(message, error = false) {
  $('notice').classList.toggle('error', error);
  $('notice').textContent = message;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, error ? 9000 : 3800);
}
function handle(fn) {
  return async event => {
    event.preventDefault();
    try { await fn(); } catch (error) { if (error.name !== 'AbortError') tell(error.message, true); }
  };
}
const highlight = () => {
  for (const link of document.links) link.classList.toggle('active', link.hash === (location.hash || '#models'));
};
highlight();
window.addEventListener('hashchange', highlight);
const list = await profiles();
let preferred = await get('preferred') || list[0]?.id;
function display(id) {
  $('profiles').replaceChildren(...list.map(item => new Option((item.id === preferred ? '默认 · ' : '') + item.name, item.id)),
    new Option('添加新配置', ''));
  $('profiles').value = id || '';
  const item = list.find(p => p.id === id) || deepseek;
  for (const field of ['base', 'name', 'model', 'context', 'key']) $(field).value = item[field] || '';
  $('remember').checked = item.remember;
  $('includeUsage').checked = item.includeUsage ?? defaultUsage(item.base);
  $('preferred').checked = id === preferred || !list.length;
  $('preferred').disabled = $('preferred').checked;
  $('delete').disabled = !id;
}
display(preferred);
$('profiles').onchange = () => display($('profiles').value);
$('add').onclick = () => { display(''); $('name').select(); };
$('base').oninput = () => {
  const old = list.find(p => p.id === $('profiles').value);
  const base = $('base').value.trim();
  if (old && $('key').value === old.key && base !== old.base) $('key').value = '';
  $('includeUsage').checked = (base === old?.base ? old.includeUsage : undefined) ?? defaultUsage(base);
};

async function readProfile() {
  const item = { id: $('profiles').value || crypto.randomUUID(), remember: $('remember').checked, context: Number($('context').value) };
  item.includeUsage = $('includeUsage').checked;
  for (const field of ['base', 'name', 'model', 'key']) item[field] = $(field).value.trim();
  validate(item);
  const old = list.find(p => p.id === item.id);
  if (old && old.key === item.key && endpoint(old.base).origin !== endpoint(item.base).origin) {
    throw new Error('更换服务商后，请使用对应服务商的新密钥');
  }
  if (!await chrome.permissions.request(access(item.base))) throw new Error('未获得访问接口的权限，配置未生效');
  return item;
}
async function commit(next, id) {
  await saveProfiles(next);
  list.splice(0, list.length, ...next);
  preferred = id;
  await set('preferred', preferred || '');
  updates.postMessage('models');
}
$('profile').onsubmit = handle(async () => {
  const item = await readProfile();
  const next = (await profiles()).filter(p => p.id !== item.id);
  next.push(item);
  await commit(next, $('preferred').checked || !preferred ? item.id : preferred);
  display(item.id);
  tell('模型已保存，可以回到视频侧栏使用');
});
$('delete').onclick = handle(async () => {
  const id = $('profiles').value;
  if (!id || !confirm('删除此模型及其密钥？')) return;
  const next = (await profiles()).filter(p => p.id !== id);
  await commit(next, preferred === id ? next[0]?.id : preferred);
  display(preferred);
  tell('模型已删除');
});
$('test').onclick = handle(async () => {
  const item = await readProfile();
  $('test').disabled = true;
  $('test').textContent = '正在连接…';
  try {
    await complete(item, [{ role: 'user', content: '请只回复 OK' }], 128, new AbortController().signal);
    tell('连接成功，收到模型回答。修改后请保存模型。');
  } finally { $('test').disabled = false; $('test').textContent = '测试连接'; }
});

let directory = await get('directory');
function folder() {
  $('directory').textContent = directory ? directory.name + ' / SideLyric' : '尚未设置';
  $('auto').disabled = $('authorize').disabled = $('forget').disabled = !directory;
}
$('auto').checked = !!directory && !!await get('auto');
folder();
$('choose').onclick = handle(async () => {
  if (!window.showDirectoryPicker) throw new Error('当前浏览器不支持选择目录，请在新版 Edge 打开设置');
  const picked = await window.showDirectoryPicker({ mode: 'readwrite', id: 'side-lyric-notes' });
  await set('directory', picked);
  directory = picked;
  folder();
  updates.postMessage('config');
  tell($('auto').checked ? '目录已更新' : '目录已选择，可勾选自动保存');
});
$('auto').onchange = handle(async () => {
  await set('auto', $('auto').checked);
  updates.postMessage('config');
  tell('自动保存设置已更新');
});
$('forget').onclick = handle(async () => {
  await set('auto', false);
  await set('directory', null);
  directory = null;
  updates.postMessage('config');
  $('auto').checked = false;
  folder();
  tell('已取消关联，已有文件仍保留');
});
$('authorize').onclick = handle(async () => {
  if (await directory.requestPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('目录未授权');
  tell('目录已授权，已补写 ' + await flushPending() + ' 份笔记');
});

let buttons = await commands(), editing = -1;
function render() {
  $('list').replaceChildren();
  buttons.forEach(({ name }, index) => {
    const row = document.createElement('div'), label = document.createElement('span');
    row.className = 'row';
    label.textContent = name;
    row.append(label);
    for (const [text, action, disabled] of [
      ['↑', () => move(index, -1), !index], ['↓', () => move(index, 1), index === buttons.length - 1],
      ['编辑', () => edit(index)], ['删除', async () => { if (confirm('删除「' + name + '」？')) { buttons.splice(index, 1); await store(); } }]
    ]) {
      const button = document.createElement('button');
      button.textContent = text;
      button.title = text === '↑' ? '上移' : text === '↓' ? '下移' : text;
      button.disabled = !!disabled;
      button.onclick = handle(action);
      row.append(button);
    }
    $('list').append(row);
  });
}
function edit(index) {
  editing = index;
  $('label').value = buttons[index]?.name || '';
  $('prompt').value = buttons[index]?.prompt || '';
  $('cancel').hidden = index < 0;
  $('submit').textContent = index < 0 ? '添加指令' : '保存修改';
  if (index >= 0) $('label').focus();
}
async function store() {
  await set('commands', buttons);
  updates.postMessage('config');
  render();
  edit(-1);
  tell('快捷指令已更新');
}
async function move(index, delta) {
  const next = index + delta;
  [buttons[index], buttons[next]] = [buttons[next], buttons[index]];
  await store();
}
$('command').onsubmit = handle(async () => {
  const item = { name: $('label').value.trim(), prompt: $('prompt').value.trim() };
  if (!item.name || !item.prompt) throw new Error('请输入按钮名称和提示词');
  buttons[editing === -1 ? buttons.length : editing] = item;
  await store();
});
$('cancel').onclick = () => edit(-1);
$('reset').onclick = handle(async () => {
  if (confirm('用默认指令替换所有自定义指令？')) { buttons = structuredClone(defaults); await store(); }
});
buttons = structuredClone(buttons);
render();
if (location.hash) document.querySelector(':target')?.scrollIntoView();
