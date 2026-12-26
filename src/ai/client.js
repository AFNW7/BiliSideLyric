import { cacheUsage } from './usage.js';

export const deepseek = {
  name: 'DeepSeek', base: 'https://api.deepseek.com', model: 'deepseek-flash', context: 64000, remember: true
};

export function endpoint(base) {
  let url;
  try { url = new URL(base); } catch { throw new Error('请输入完整的 HTTPS 接口地址'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.hostname.includes('*')) {
    throw new Error('仅支持 HTTPS 地址，请移除网址中的账号、查询参数及锚点');
  }
  url.pathname = url.pathname.replace(/\/+$/, '').replace(/\/chat\/completions$/, '') + '/chat/completions';
  return url;
}

export function access(base) {
  return { origins: ['https://' + endpoint(base).hostname + '/*'] };
}

// 部分兼容接口拒绝 stream_options，默认只对明确支持的服务开启。
export function defaultUsage(base) {
  try { return ['api.deepseek.com', 'api.openai.com'].includes(endpoint(base).hostname); }
  catch { return false; }
}

export function validate(profile) {
  endpoint(profile.base);
  if (!profile.name || !profile.model) throw new Error('请填写配置名称和模型 ID');
  if (!/^[\x21-\x7e]+$/.test(profile.key)) throw new Error('请填写有效的 API Key');
  if (!Number.isInteger(profile.context) || profile.context < 4096 || profile.context > 2000000) {
    throw new Error('上下文容量须为 4096 到 2000000 之间的整数');
  }
}

const errors = {
  400: '请求参数或上下文长度不符合模型要求，请检查模型 ID 和容量',
  401: 'API Key 无效，请检查密钥', 402: '模型账户余额不足', 403: '模型服务拒绝访问',
  404: '未找到模型或接口，请检查 Base URL 和模型 ID',
  413: '请求过长，请调低上下文容量以分段处理', 422: '模型不支持当前参数',
  429: '请求频率或额度已达上限，请稍后再试'
};

function choice(data) {
  if (data?.error) throw new Error('模型服务返回错误，请核对配置和额度');
  const item = data?.choices?.[0];
  if (item?.finish_reason === 'length') throw new Error('模型输出达到长度限制，请要求更精简的回答');
  if (item?.finish_reason === 'content_filter') throw new Error('回答被服务商过滤');
  const text = item?.delta?.content ?? item?.message?.content;
  return typeof text === 'string' ? text : '';
}

/** 兼容标准 SSE 和直接返回 JSON 的服务，忽略推理字段及心跳。 */
export async function readAnswer(response, emit, report) {
  let answer = '', usage = null;
  const append = data => {
    const text = choice(data);
    // 有些接口在结束标记前单独发送空 choices 的统计块，也可能多次返回累计值。
    if (data?.usage) usage = cacheUsage(data.usage) ?? usage;
    if (text) { answer += text; emit(text); }
  };
  if (response.headers.get('content-type')?.includes('application/json')) {
    append(await response.json());
  } else {
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '', finished = false;
    try {
      outer: while (true) {
        const { value, done } = await reader.read();
        const lines = (buffer + (value || '')).split(/\r?\n/);
        buffer = done ? '' : lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') { finished = true; break outer; }
          if (!payload) continue;
          const data = JSON.parse(payload);
          append(data);
          if (data.choices?.[0]?.finish_reason) finished = true;
        }
        if (done) break;
      }
    } finally { await reader.cancel().catch(() => {}); }
    if (!finished) throw new Error('模型响应中断，未保存不完整的回答');
  }
  if (!answer.trim()) throw new Error('没有收到有效回答，请检查接口是否支持 Chat Completions');
  report?.(usage);
  return answer;
}

export async function complete(profile, messages, maxTokens, signal, emit = () => {}, report) {
  validate(profile);
  const url = endpoint(profile.base);
  if (!await chrome.permissions.contains(access(profile.base))) throw new Error('接口权限已失效，请在 AI 设置中重新保存模型');
  const body = { model: profile.model, messages, stream: true, max_tokens: maxTokens };
  if (profile.includeUsage ?? defaultUsage(profile.base)) body.stream_options = { include_usage: true };
  if (url.hostname === 'api.deepseek.com' && profile.model !== 'deepseek-reasoner') body.thinking = { type: 'disabled' };
  const timer = AbortSignal.timeout(240000);
  const controller = new AbortController();
  const stop = () => controller.abort();
  signal.addEventListener('abort', stop);
  timer.addEventListener('abort', stop);
  try {
    signal.throwIfAborted();
    const response = await fetch(url, {
      method: 'POST', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      headers: { Authorization: 'Bearer ' + profile.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: controller.signal
    });
    if (!response.ok) throw new Error(errors[response.status] || '模型服务返回 HTTP ' + response.status);
    return await readAnswer(response, emit, report);
  } catch (error) {
    if (signal.aborted) throw signal.reason;
    if (timer.aborted) throw new Error('模型响应超时，请稍后重试');
    if (error instanceof TypeError) throw new Error('连接失败，请检查网络、接口地址和站点授权');
    if (error instanceof SyntaxError) throw new Error('模型响应格式不符合 Chat Completions 协议');
    throw error;
  } finally {
    timer.removeEventListener('abort', stop);
    signal.removeEventListener('abort', stop);
  }
}
