import { RUNTIME_METRICS_CAPACITY, RuntimeMetrics } from './runtime-metrics';

describe('RuntimeMetrics（T5.6 关键指标）', () => {
  it('记录请求并聚合快照', () => {
    const metrics = new RuntimeMetrics();
    metrics.record({ method: 'GET', path: '/v1/health', statusCode: 200, durationMs: 5, at: 1 });
    metrics.record({ method: 'GET', path: '/v1/health', statusCode: 500, durationMs: 15, at: 2 });

    const snapshot = metrics.snapshot('2026-12-11T00:00:00.000Z');
    expect(snapshot.total).toBe(2);
    expect(snapshot.statusClasses).toEqual({
      success: 1,
      redirect: 0,
      clientError: 0,
      serverError: 1,
    });
    expect(snapshot.errorRate).toBe(0.5);
    expect(snapshot.avgLatencyMs).toBe(10);
    expect(snapshot.p95LatencyMs).toBe(15);
    expect(snapshot.generatedAt).toBe('2026-12-11T00:00:00.000Z');
  });

  it('超出容量丢弃最早记录', () => {
    const metrics = new RuntimeMetrics();
    for (let i = 0; i < RUNTIME_METRICS_CAPACITY + 5; i += 1) {
      metrics.record({ method: 'GET', path: `/v1/p/${i}`, statusCode: 200, durationMs: 1, at: i });
    }
    const snapshot = metrics.snapshot();
    expect(snapshot.total).toBe(RUNTIME_METRICS_CAPACITY);
    expect(snapshot.topPaths.some((item) => item.path === 'GET /v1/p/0')).toBe(false);
  });
});
