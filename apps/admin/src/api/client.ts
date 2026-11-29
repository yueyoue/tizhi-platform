/**
 * 请求层：统一前缀 /v1、统一错误体解析、x-client 端标识（§2.5-4）。
 * 后台固定 x-client=web；令牌存 localStorage（登录接入后生效）。
 */
export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody,
  ) {
    super(body.message);
    this.name = 'ApiError';
  }
}

const API_PREFIX = '/v1';
const CLIENT = 'web';

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${API_PREFIX}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      'x-client': CLIENT,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (res.status === 204) return undefined as T;

  const body = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody>;
  if (!res.ok) {
    throw new ApiError(res.status, {
      code: body.code ?? 'INTERNAL_ERROR',
      message: body.message ?? `请求失败（${res.status}）`,
      details: body.details,
    });
  }
  return body as T;
}
