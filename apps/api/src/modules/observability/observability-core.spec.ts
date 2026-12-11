import {
  percentile,
  statusClass,
  summarizeRequests,
  type RequestRecord,
} from './observability-core';

const NOW = '2026-12-11T00:00:00.000Z';

function record(statusCode: number, durationMs: number, path = '/v1/health'): RequestRecord {
  return { method: 'GET', path, statusCode, durationMs, at: Date.parse(NOW) };
}

describe('可观测口径核心（T5.6）', () => {
  describe('statusClass', () => {
    it('按区间归类四档状态', () => {
      expect(statusClass(200)).toBe('success');
      expect(statusClass(302)).toBe('redirect');
      expect(statusClass(404)).toBe('clientError');
      expect(statusClass(500)).toBe('serverError');
      expect(statusClass(503)).toBe('serverError');
    });
  });

  describe('percentile', () => {
    it('空样本记 0', () => {
      expect(percentile([], 95)).toBe(0);
    });

    it('P95 取升序后第 ceil(0.95n)-1 个样本', () => {
      const samples = [10, 20, 30, 40, 50, 60, 70, 80, 90, 1000];
      expect(percentile(samples, 95)).toBe(1000);
      expect(percentile(samples, 50)).toBe(50);
    });

    it('不修改入参数组', () => {
      const samples = [5, 1, 3];
      expect(percentile(samples, 100)).toBe(5);
      expect(samples).toEqual([5, 1, 3]);
    });
  });

  describe('summarizeRequests', () => {
    it('空记录返回全零快照', () => {
      expect(summarizeRequests([], NOW)).toEqual({
        generatedAt: NOW,
        total: 0,
        statusClasses: { success: 0, redirect: 0, clientError: 0, serverError: 0 },
        errorRate: 0,
        avgLatencyMs: 0,
        p95LatencyMs: 0,
        topPaths: [],
      });
    });

    it('聚合状态分布、错误率、延迟与热门路径', () => {
      const records = [
        record(200, 10, '/v1/health'),
        record(201, 20, '/v1/orders'),
        record(404, 30, '/v1/orders'),
        record(500, 40, '/v1/orders'),
      ];
      expect(summarizeRequests(records, NOW)).toEqual({
        generatedAt: NOW,
        total: 4,
        statusClasses: { success: 2, redirect: 0, clientError: 1, serverError: 1 },
        errorRate: 0.25,
        avgLatencyMs: 25,
        p95LatencyMs: 40,
        topPaths: [
          { path: 'GET /v1/orders', count: 3 },
          { path: 'GET /v1/health', count: 1 },
        ],
      });
    });

    it('topPaths 最多 5 条且同数按路径字典序', () => {
      const paths = ['/z', '/a', '/e', '/b', '/d', '/c'];
      const records = paths.map((path) => record(200, 1, path));
      const { topPaths } = summarizeRequests(records, NOW);
      expect(topPaths).toHaveLength(5);
      expect(topPaths.map((item) => item.path)).toEqual([
        'GET /a',
        'GET /b',
        'GET /c',
        'GET /d',
        'GET /e',
      ]);
    });
  });
});
