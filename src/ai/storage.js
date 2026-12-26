import { defaults } from './prompts.js';

let db;
const openDatabase = () => new Promise((resolve, reject) => {
  const open = indexedDB.open('sidelyric-ai', 1);
  open.onupgradeneeded = () => {
    open.result.createObjectStore('preferences');
    open.result.createObjectStore('threads', { keyPath: 'id' }).createIndex('key', 'key');
  };
  open.onsuccess = () => resolve(open.result);
  open.onerror = () => reject(open.error);
});

async function transaction(name, write, run) {
  const database = await (db ??= openDatabase());
  return new Promise((resolve, reject) => {
    const tx = database.transaction(name, write ? 'readwrite' : 'readonly');
    const request = run(tx.objectStore(name));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error || new Error('无法访问本机存储'));
  });
}

export const get = key => transaction('preferences', false, store => store.get(key));
export const set = (key, value) => transaction('preferences', true, store => store.put(value, key));
export const commands = async () => await get('commands') ?? defaults;
export const save = thread => transaction('threads', true, store => store.put(thread));
export const remove = id => transaction('threads', true, store => store.delete(id));
export const clear = () => transaction('threads', true, store => store.clear());
export async function history(key) {
  const list = await transaction('threads', false, store => key ? store.index('key').getAll(key) : store.getAll());
  return list.sort((a, b) => b.updated - a.updated);
}

/** 仅扩展页面能访问此 IndexedDB，临时密钥使用默认受信任上下文的 session 区。 */
export async function profiles() {
  const list = await get('profiles') || [];
  const keys = await chrome.storage.session.get(list.map(item => 'ai-' + item.id));
  return list.map(item => item.remember ? item : { ...item, key: keys['ai-' + item.id] || '' });
}
export async function saveProfiles(list) {
  const old = await get('profiles') || [];
  const temporary = Object.fromEntries(list.filter(item => !item.remember).map(item => ['ai-' + item.id, item.key]));
  await chrome.storage.session.set(temporary);
  await chrome.storage.session.remove(old.map(item => 'ai-' + item.id).filter(id => !(id in temporary)));
  await set('profiles', list.map(item => item.remember ? item : { ...item, key: '' }));
}
