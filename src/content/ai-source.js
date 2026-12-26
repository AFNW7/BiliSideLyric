import { askPage } from './page-bridge.js';
import { pageKey } from './selectors.js';

const documentId = crypto.randomUUID();
const changed = '视频或字幕已切换，请确认后重试';
const fingerprints = new WeakMap();

async function trackId(source) {
  if (source.domMode) return 'capture';
  if (!source.manual) return 'online:' + source.status.selected;
  const cues = source.cues;
  if (!fingerprints.has(cues)) {
    const bytes = new TextEncoder().encode(JSON.stringify(cues));
    fingerprints.set(cues, crypto.subtle.digest('SHA-256', bytes)
      .then(buffer => 'local:' + [...new Uint8Array(buffer)].map(n => n.toString(16).padStart(2, '0')).join('')));
  }
  return fingerprints.get(cues);
}

/** 侧栏轮询只返回元数据，用户发送时才复制字幕。 */
async function metadata(source) {
  const { info, status, generation } = source;
  const ready = status.phase === 'ready' && !!source.cues.length && !!info;
  const track = ready ? await trackId(source) : '';
  if (!source.isCurrent(generation)) throw new Error(changed);
  const videoId = info ? info.aid + ':' + info.cid : '';
  const key = track ? videoId + ':' + track : '';
  const href = new URL(pageKey(), location.origin);
  if (info?.page) href.searchParams.set('p', info.page);
  if (info?.episodeKey) { href.pathname = info.episodeKey; href.search = ''; }
  return {
    title: status.title, videoId, key, page: info?.page, bvid: info?.bvid, href: href.href,
    token: [documentId, generation, key].join('/'), pageKey: source.key,
    source: status.source, count: ready ? source.cues.length : 0, partial: !!source.domMode,
    phase: status.phase, message: status.message
  };
}

async function verify(source, expected) {
  const generation = source.generation;
  const { player } = await askPage('context');
  const current = await metadata(source);
  if (!source.isCurrent(generation) || !current.key || current.token !== expected ||
      !player || player.aid + ':' + player.cid !== current.videoId ||
      (player.bvid && current.bvid && player.bvid !== current.bvid)) throw new Error(changed);
  return current;
}

export async function aiSource(source, video, message) {
  if (!video?.isConnected || !source.isCurrent()) throw new Error('请等待当前播放器就绪');
  const meta = await metadata(source);
  if (message.type === 'SL_AI_STATUS') return meta;
  if (message.token !== meta.token) throw new Error(changed);
  if (message.type === 'SL_AI_SNAPSHOT') {
    let generation = source.generation;
    if (!meta.key && meta.phase !== 'loading' && !source.manual && !source.domMode && !source.tracks.length) {
      generation++;
      await source.start();
    }
    const deadline = Date.now() + 25000;
    while (source.status.phase === 'loading' && source.isCurrent(generation) && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 150));
    }
    const next = await metadata(source);
    if (!source.isCurrent(generation) || meta.pageKey !== next.pageKey ||
        (meta.videoId && meta.videoId !== next.videoId)) throw new Error(changed);
    if (!next.key) throw new Error('暂无可核实的字幕。请先加载、导入或采集字幕，也可以取消勾选字幕后自由提问。');
    const verified = await verify(source, next.token);
    return { ...verified, cues: source.cues.map(({ from, content }) => ({ from, content })) };
  }
  await verify(source, message.token);
  if (message.type === 'SL_AI_SEEK') {
    const seconds = message.seconds;
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > video.duration) throw new Error('该时间超出视频范围');
    video.currentTime = seconds;
  }
  return true;
}
