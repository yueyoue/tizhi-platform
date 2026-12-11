import { randomUUID } from 'node:crypto';

import type { RuntimeMetrics } from '../modules/observability/runtime-metrics';

/** 携带可观测上下文的请求（不依赖 express 全局类型） */
export interface ObservabilityRequest {
  headers: Record<string, unknown>;
  method?: string;
  originalUrl?: string;
  url?: string;
  client?: string;
  requestId?: string;
  user?: { userId?: string };
}

interface HttpResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  on(event: 'finish', listener: () => void): void;
}

/** 透传的 requestId 必须短且只含安全字符，防止日志注入与超长头 */
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

/**
 * 可观测中间件（T5.6）：透传或生成 requestId，并在响应结束时记录请求指标。
 * requestId 经响应头回传，贯穿错误上报事件，实现「人为抛错可在上报端查到」的关联。
 */
export function createObservabilityMiddleware(metrics: RuntimeMetrics) {
  return (req: ObservabilityRequest, res: HttpResponse, next: () => void): void => {
    const startedAt = Date.now();
    const raw = req.headers['x-request-id'];
    const requestId = typeof raw === 'string' && REQUEST_ID_PATTERN.test(raw) ? raw : randomUUID();

    req.requestId = requestId;
    res.setHeader('x-request-id', requestId);

    res.on('finish', () => {
      const url = req.originalUrl ?? req.url ?? '';
      metrics.record({
        method: req.method ?? 'UNKNOWN',
        // 只记路径，不带 query（可能含手机号/token 等参数）
        path: url.split('?')[0] || '',
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt,
        client: req.client,
        at: startedAt,
      });
    });

    next();
  };
}
