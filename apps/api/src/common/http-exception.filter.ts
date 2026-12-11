import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Optional,
} from '@nestjs/common';
import { ApiErrorBody, ErrorCode, ErrorCodes } from '@tizhi/shared';

import { ErrorReporter, type ErrorReportInput } from '../modules/observability/error-reporter';
import type { ObservabilityRequest } from './observability.middleware';
import { JsonLogger } from './json-logger';

/** HTTP 状态 → 统一错误码 */
export function statusToErrorCode(status: number): ErrorCode {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return ErrorCodes.VALIDATION_ERROR;
    case HttpStatus.UNAUTHORIZED:
      return ErrorCodes.UNAUTHORIZED;
    case HttpStatus.FORBIDDEN:
      return ErrorCodes.FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return ErrorCodes.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ErrorCodes.CONFLICT;
    case HttpStatus.TOO_MANY_REQUESTS:
      return ErrorCodes.RATE_LIMITED;
    default:
      return ErrorCodes.INTERNAL_ERROR;
  }
}

interface JsonResponse {
  status(code: number): JsonResponse;
  json(body: unknown): void;
}

/**
 * 统一错误体：所有非 2xx 响应均为 { code, message, details? }。
 *
 * T5.6：5xx 额外走错误上报端（ErrorReporter）+ 结构化事件日志；
 * 4xx 是业务可预期错误，不污染上报端，只由访问日志（RuntimeMetrics）统计。
 * 依赖参数可选以保持既有单测的无参构造可用；运行时由 Nest 注入单例。
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(
    // 测试内自建的探针模块也会注册本过滤器但不提供依赖，故显式 Optional
    @Optional() private readonly reporter?: ErrorReporter,
    @Optional() private readonly logger?: JsonLogger,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const res = http.getResponse<JsonResponse>();
    const req =
      typeof http.getRequest === 'function' ? http.getRequest<ObservabilityRequest>() : undefined;

    let status: number;
    let code: ErrorCode;
    let message: string;
    let reportedMessage: string;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = statusToErrorCode(status);
      const payload = exception.getResponse();
      message =
        typeof payload === 'string'
          ? payload
          : ((payload as { message?: string })?.message ?? exception.message);
      reportedMessage = String(message);
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      code = ErrorCodes.INTERNAL_ERROR;
      message = '服务器内部错误';
      // 未知异常的内部 message（可能含密钥/SQL）绝不进入上报端或响应体
      reportedMessage = message;
    }

    const body: ApiErrorBody = { code, message: String(message) };
    res.status(status).json(body);

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.report(exception, req, { status, code, message: reportedMessage });
    }
  }

  private report(
    exception: unknown,
    req: ObservabilityRequest | undefined,
    fields: { status: number; code: string; message: string },
  ): void {
    const path = String(req?.originalUrl ?? req?.url ?? '').split('?')[0] || '';
    const errorType = exception instanceof Error ? exception.constructor.name : typeof exception;
    const input: ErrorReportInput = {
      requestId: req?.requestId,
      method: req?.method ?? 'UNKNOWN',
      path,
      statusCode: fields.status,
      code: fields.code,
      errorType,
      message: fields.message,
      client: typeof req?.client === 'string' ? req.client : undefined,
      userId: req?.user?.userId,
    };

    this.reporter?.report(input);
    this.logger?.event('observability.error', {
      requestId: input.requestId,
      method: input.method,
      path: input.path,
      statusCode: input.statusCode,
      code: input.code,
      errorType,
    });
  }
}
