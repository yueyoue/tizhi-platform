import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { ApiErrorBody, ErrorCode, ErrorCodes } from '@tizhi/shared';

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

/** 统一错误体：所有非 2xx 响应均为 { code, message, details? } */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<JsonResponse>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message =
        typeof payload === 'string'
          ? payload
          : ((payload as { message?: string })?.message ?? exception.message);
      const body: ApiErrorBody = { code: statusToErrorCode(status), message: String(message) };
      res.status(status).json(body);
      return;
    }

    const body: ApiErrorBody = {
      code: ErrorCodes.INTERNAL_ERROR,
      message: '服务器内部错误',
    };
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }
}
