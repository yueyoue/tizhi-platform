import { request } from './client';

/** 后台数据报表（T5.5）：口径以服务端为准，金额单位分，比率 0–1 */
export interface FunnelStep {
  step: 'view' | 'order' | 'paid';
  count: number;
  conversionRate: number;
}

export interface MetricsOverview {
  from: string;
  to: string;
  gmvCents: number;
  orderCount: number;
  paidOrderCount: number;
  ordersByStatus: Record<string, number>;
  assessmentSessions: number;
  submittedSessions: number;
  assessmentCompletionRate: number;
  reportCompletionRate: number;
  funnel: FunnelStep[];
}

export interface MetricsQuery {
  from?: string;
  to?: string;
}

export function fetchMetricsOverview(query: MetricsQuery = {}): Promise<MetricsOverview> {
  const params = new URLSearchParams();
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  const suffix = params.toString();
  return request<MetricsOverview>(`/admin/metrics/overview${suffix ? `?${suffix}` : ''}`);
}
