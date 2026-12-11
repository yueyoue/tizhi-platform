import type { RuntimeMetrics } from '../modules/observability/runtime-metrics';
import {
  createObservabilityMiddleware,
  type ObservabilityRequest,
} from './observability.middleware';

function setup(headers: Record<string, unknown> = {}) {
  const record = jest.fn();
  const metrics = { record } as unknown as RuntimeMetrics;
  const req: ObservabilityRequest = {
    headers,
    method: 'GET',
    originalUrl: '/v1/health?token=secret',
    client: 'android',
  };
  let onFinish: (() => void) | undefined;
  const res = {
    statusCode: 200,
    setHeader: jest.fn(),
    on: jest.fn((_event: string, listener: () => void) => {
      onFinish = listener;
    }),
  };
  const next = jest.fn();

  createObservabilityMiddleware(metrics)(
    req,
    res as unknown as Parameters<ReturnType<typeof createObservabilityMiddleware>>[1],
    next,
  );
  return { req, res, next, record, finish: () => onFinish?.() };
}

describe('可观测中间件（T5.6）', () => {
  it('透传合法 requestId 并回写响应头', () => {
    const { req, res, next } = setup({ 'x-request-id': 'obs-e2e-123' });
    expect(req.requestId).toBe('obs-e2e-123');
    expect(res.setHeader).toHaveBeenCalledWith('x-request-id', 'obs-e2e-123');
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('非法 requestId 替换为 UUID', () => {
    const { req } = setup({ 'x-request-id': 'bad id with spaces' });
    expect(req.requestId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('响应结束时只记录路径、状态码与耗时，不带 query', () => {
    const { record, finish } = setup();
    finish();
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        path: '/v1/health',
        statusCode: 200,
        client: 'android',
      }),
    );
    expect(record.mock.calls[0][0].durationMs).toBeGreaterThanOrEqual(0);
  });
});
