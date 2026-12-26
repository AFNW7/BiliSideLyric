const count = n => Number.isSafeInteger(n) && n >= 0;

/** 支持 DeepSeek 的命中 / 未命中计数和兼容接口的嵌套计数。缺少统计不能视为零命中。 */
export function cacheUsage(usage) {
  if (!usage) return null;
  const hit = usage.prompt_cache_hit_tokens ?? usage.prompt_tokens_details?.cached_tokens;
  const miss = usage.prompt_cache_miss_tokens;
  if (!count(hit)) return null;
  const input = usage.prompt_tokens ?? (count(miss) ? hit + miss : null);
  if (!count(input) || !input || input < hit) return null;
  if (miss != null && (!count(miss) || hit + miss !== input)) return null;
  return { hit, input };
}

/** 每个成功请求只计一次，包括分段提炼和最后汇总。按输入量加权，保留统计覆盖范围。 */
export function combineUsage(reports) {
  const totals = { hit: 0, input: 0, reported: 0, calls: reports.length };
  for (const report of reports) {
    if (!report) continue;
    totals.hit += report.hit;
    totals.input += report.input;
    totals.reported++;
  }
  return totals.reported ? totals : null;
}
