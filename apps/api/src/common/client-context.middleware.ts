import { DEFAULT_CLIENT_TYPE, ClientType, isClientType } from '@tizhi/shared';

export const CLIENT_HEADER = 'x-client';

/** 携带端上下文的请求（结构化类型，不依赖 express 类型） */
export interface RequestWithClient {
  headers: Record<string, unknown>;
  client: ClientType;
}

/**
 * `x-client` 中间件（小程序预留 §2.5-4）：
 * 所有接口带 x-client（android / wxmini / web）；
 * 缺省或非法值落默认端 android。
 */
export function clientContextMiddleware(
  req: RequestWithClient,
  _res: unknown,
  next: () => void,
): void {
  const raw = req.headers[CLIENT_HEADER];
  const value = Array.isArray(raw) ? raw[0] : raw;
  req.client = isClientType(value) ? value : DEFAULT_CLIENT_TYPE;
  next();
}
