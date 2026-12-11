import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';

import { ErrorReporter } from '../modules/observability/error-reporter';
import { JsonLogger } from './json-logger';
import { HttpExceptionFilter, statusToErrorCode } from './http-exception.filter';

function createHost(req: Record<string, unknown> = {}): {
  host: ArgumentsHost;
  captured: { status?: number; body?: unknown };
} {
  const captured: { status?: number; body?: unknown } = {};
  const res = {
    status(code: number) {
      captured.status = code;
      return res;
    },
    json(body: unknown) {
      captured.body = body;
    },
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => res, getRequest: () => req }),
  } as unknown as ArgumentsHost;
  return { host, captured };
}

describe('统一错误体', () => {
  it('状态码 → 错误码映射', () => {
    expect(statusToErrorCode(HttpStatus.BAD_REQUEST)).toBe('VALIDATION_ERROR');
    expect(statusToErrorCode(HttpStatus.UNAUTHORIZED)).toBe('UNAUTHORIZED');
    expect(statusToErrorCode(HttpStatus.FORBIDDEN)).toBe('FORBIDDEN');
    expect(statusToErrorCode(HttpStatus.NOT_FOUND)).toBe('NOT_FOUND');
    expect(statusToErrorCode(HttpStatus.CONFLICT)).toBe('CONFLICT');
    expect(statusToErrorCode(HttpStatus.TOO_MANY_REQUESTS)).toBe('RATE_LIMITED');
    expect(statusToErrorCode(HttpStatus.INTERNAL_SERVER_ERROR)).toBe('INTERNAL_ERROR');
  });

  it('HttpException → { code, message }', () => {
    const { host, captured } = createHost();
    new HttpExceptionFilter().catch(new HttpException('参数不合法', HttpStatus.BAD_REQUEST), host);
    expect(captured.status).toBe(400);
    expect(captured.body).toEqual({ code: 'VALIDATION_ERROR', message: '参数不合法' });
  });

  it('未知异常 → 500 INTERNAL_ERROR，不泄露内部信息', () => {
    const { host, captured } = createHost();
    new HttpExceptionFilter().catch(new Error('db password is xxx'), host);
    expect(captured.status).toBe(500);
    expect(captured.body).toEqual({ code: 'INTERNAL_ERROR', message: '服务器内部错误' });
  });

  describe('5xx 错误上报（T5.6）', () => {
    it('未知异常上报安全字段，内部 message 不进上报端', () => {
      const reporter = new ErrorReporter();
      const logger = { event: jest.fn() } as unknown as JsonLogger;
      const req = {
        method: 'GET',
        originalUrl: '/v1/system/fault?tag=secret',
        requestId: 'req-1',
        client: 'android',
        user: { userId: 'u-1' },
      };
      const { host } = createHost(req);

      new HttpExceptionFilter(reporter, logger).catch(new TypeError('db password is xxx'), host);

      const events = reporter.list();
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        requestId: 'req-1',
        method: 'GET',
        path: '/v1/system/fault',
        statusCode: 500,
        code: 'INTERNAL_ERROR',
        errorType: 'TypeError',
        message: '服务器内部错误',
        client: 'android',
        userId: 'u-1',
      });
      expect(logger.event).toHaveBeenCalledWith(
        'observability.error',
        expect.objectContaining({
          requestId: 'req-1',
          statusCode: 500,
          errorType: 'TypeError',
        }),
      );
    });

    it('4xx 不上报', () => {
      const reporter = new ErrorReporter();
      const { host } = createHost();
      new HttpExceptionFilter(reporter).catch(new HttpException('参数不合法', 400), host);
      expect(reporter.count()).toBe(0);
    });

    it('5xx 的 HttpException 上报对外 message', () => {
      const reporter = new ErrorReporter();
      const { host } = createHost({ method: 'POST', url: '/v1/orders' });
      new HttpExceptionFilter(reporter).catch(new HttpException('下游超时', 502), host);
      expect(reporter.list()[0]).toMatchObject({ statusCode: 502, message: '下游超时' });
    });
  });
});
