import { request } from './client';

/** 可观测（T5.6）：错误上报端与运行时指标，字段以服务端为准 */
export interface ErrorEvent {
  id: string;
  timestamp: string;
  requestId?: string;
  method: string;
  path: string;
  statusCode: number;
  code: string;
  errorType: string;
  message: string;
  client?: string;
  userId?: string;
}

export interface ErrorEventsResponse {
  items: ErrorEvent[];
  total: number;
}

export interface StatusClasses {
  success: number;
  redirect: number;
  clientError: number;
  serverError: number;
}

export interface MetricsSnapshot {
  generatedAt: string;
  total: number;
  statusClasses: StatusClasses;
  errorRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  topPaths: Array<{ path: string; count: number }>;
}

export interface ErrorQuery {
  requestId?: string;
  limit?: number;
}

export function fetchErrors(query: ErrorQuery = {}): Promise<ErrorEventsResponse> {
  const params = new URLSearchParams();
  if (query.requestId) params.set('requestId', query.requestId);
  if (query.limit) params.set('limit', String(query.limit));
  const suffix = params.toString();
  return request<ErrorEventsResponse>(`/admin/observability/errors${suffix ? `?${suffix}` : ''}`);
}

export function fetchRuntimeMetrics(): Promise<MetricsSnapshot> {
  return request<MetricsSnapshot>('/admin/observability/metrics');
}
