async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

async function send(tabId, type, token, seconds) {
  if (!tabId) throw new Error('请先打开一个 B 站视频');
  const reply = await chrome.tabs.sendMessage(tabId, { type, token, seconds }, { frameId: 0 })
    .catch(() => { throw new Error('请在 B 站视频页使用，更新扩展后需刷新视频页'); });
  if (!reply?.ok) throw new Error(reply?.error || '当前视频不可用');
  return reply.data;
}

/** 侧栏可能跨标签页常驻，生成与跳转均绑定用户点击时的视频。 */
export async function current() {
  const tabId = await activeTab();
  const meta = await send(tabId, 'SL_AI_STATUS');
  return { ...meta, tabId };
}

export async function snapshot(meta, signal) {
  if (!meta || meta.tabId !== await activeTab()) throw new Error('请先连接当前视频，或取消勾选字幕后自由提问');
  signal.throwIfAborted();
  const pending = send(meta.tabId, 'SL_AI_SNAPSHOT', meta.token);
  const value = await Promise.race([pending, new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  })]);
  return { ...value, tabId: meta.tabId };
}

export async function verify(video, seconds) {
  if (!video) return;
  if (video.tabId !== await activeTab()) throw new Error('当前标签页已切换');
  await send(video.tabId, seconds === undefined ? 'SL_AI_VERIFY' : 'SL_AI_SEEK', video.token, seconds);
}
