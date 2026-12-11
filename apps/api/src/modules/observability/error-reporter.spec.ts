import { ERROR_REPORTER_CAPACITY, ErrorReporter, type ErrorReportInput } from './error-reporter';

function input(overrides: Partial<ErrorReportInput> = {}): ErrorReportInput {
  return {
    method: 'GET',
    path: '/v1/system/fault',
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    errorType: 'Error',
    message: '服务器内部错误',
    ...overrides,
  };
}

describe('ErrorReporter（T5.6 错误上报端）', () => {
  it('上报事件分配 id 与时间戳，新的在前', () => {
    const reporter = new ErrorReporter();
    const first = reporter.report(
      input({ requestId: 'r1', timestamp: '2026-12-11T00:00:00.000Z' }),
    );
    const second = reporter.report(
      input({ requestId: 'r2', timestamp: '2026-12-11T00:00:01.000Z' }),
    );

    expect(first.id).toMatch(/^err-\d+-\d+$/);
    expect(first.timestamp).toBe('2026-12-11T00:00:00.000Z');
    expect(second.id).not.toBe(first.id);
    expect(reporter.list().map((event) => event.requestId)).toEqual(['r2', 'r1']);
  });

  it('按 requestId 与 code 过滤，limit 限幅', () => {
    const reporter = new ErrorReporter();
    reporter.report(input({ requestId: 'target', code: 'INTERNAL_ERROR' }));
    reporter.report(input({ requestId: 'other', code: 'INTERNAL_ERROR' }));
    reporter.report(input({ requestId: 'target', code: 'VALIDATION_ERROR', statusCode: 400 }));

    expect(reporter.list({ requestId: 'target' })).toHaveLength(2);
    expect(reporter.list({ code: 'INTERNAL_ERROR' })).toHaveLength(2);
    expect(reporter.list({ requestId: 'target', code: 'INTERNAL_ERROR' })).toHaveLength(1);
    expect(reporter.list({ limit: 1 })).toHaveLength(1);
    expect(reporter.list({ limit: 9999 })).toHaveLength(3);
  });

  it('超出容量只保留最近 200 条', () => {
    const reporter = new ErrorReporter();
    for (let i = 0; i < ERROR_REPORTER_CAPACITY + 10; i += 1) {
      reporter.report(input({ requestId: `r-${i}` }));
    }
    expect(reporter.count()).toBe(ERROR_REPORTER_CAPACITY);
    expect(reporter.list({ limit: 1 })[0].requestId).toBe(`r-${ERROR_REPORTER_CAPACITY + 9}`);
    expect(reporter.list({ requestId: 'r-0' })).toHaveLength(0);
  });
});
