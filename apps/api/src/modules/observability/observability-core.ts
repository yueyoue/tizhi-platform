/**
 * 可观测口径核心（T5.6）：纯函数，供运行时指标聚合与单测复用。
 *
 * 数据来源是进程内请求记录（见 runtime-metrics.ts），不落库、不含用户健康原文；
 * 错误明细走 error-reporter.ts 的独立环形缓冲，两者都不复制业务数据。
 */

export interface RequestRecord {
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  client?: string;
  /** 请求进入的时间戳（epoch ms），用于排序与窗口外分析 */
  at: number;
}

export interface StatusClasses {
  success: number;
  redirect: number;
  clientError: number;
  serverError: number;
}

export interface TopPath {
  path: string;
  count: number;
}

export interface MetricsSnapshot {
  generatedAt: string;
  total: number;
  statusClasses: StatusClasses;
  /** 5xx 占比，0–1，保留 4 位小数 */
  errorRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  topPaths: TopPath[];
}

const round4 = (value: number): number => Math.round(value * 1e4) / 1e4;

/** HTTP 状态归到四档：2xx/3xx/4xx/5xx（非标准码按数值区间归类） */
export function statusClass(statusCode: number): keyof StatusClasses {
  if (statusCode >= 500) return 'serverError';
  if (statusCode >= 400) return 'clientError';
  if (statusCode >= 300) return 'redirect';
  return 'success';
}

/** 百分位：样本升序后取 ceil(p/100 * n) - 1；空样本记 0 */
export function percentile(samples: readonly number[], p: number): number {
  if (samples.length === 0) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  const index = Math.max(0, Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1));
  return round4(sorted[index]);
}

/**
 * 聚合请求记录为关键指标快照。
 * generatedAt 由调用方注入，保证纯函数可测（生产用 new Date().toISOString()）。
 */
export function summarizeRequests(
  records: readonly RequestRecord[],
  generatedAt: string,
): MetricsSnapshot {
  const statusClasses: StatusClasses = {
    success: 0,
    redirect: 0,
    clientError: 0,
    serverError: 0,
  };
  const durations: number[] = [];
  const pathCounts = new Map<string, number>();

  for (const record of records) {
    statusClasses[statusClass(record.statusCode)] += 1;
    durations.push(record.durationMs);
    const key = `${record.method} ${record.path}`;
    pathCounts.set(key, (pathCounts.get(key) ?? 0) + 1);
  }

  const total = records.length;
  const topPaths: TopPath[] = [...pathCounts.entries()]
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path))
    .slice(0, 5);

  return {
    generatedAt,
    total,
    statusClasses,
    errorRate: total ? round4(statusClasses.serverError / total) : 0,
    avgLatencyMs: total ? round4(durations.reduce((sum, ms) => sum + ms, 0) / total) : 0,
    p95LatencyMs: percentile(durations, 95),
    topPaths,
  };
}
