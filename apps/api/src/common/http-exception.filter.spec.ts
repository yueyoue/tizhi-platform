import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';

import { HttpExceptionFilter, statusToErrorCode } from './http-exception.filter';

function createHost(): { host: ArgumentsHost; captured: { status?: number; body?: unknown } } {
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
    switchToHttp: () => ({ getResponse: () => res }),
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
});
