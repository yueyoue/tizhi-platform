/**
 * 全站共享常量与错误码。
 *
 * 约束（docs/DEV_PROGRESS.md §2.5 预留项 5）：
 * 全站 API 前缀固定 `/v1`，任何新路由不得使用裸路由。
 */

/** 全站 API 前缀 */
export const API_PREFIX = '/v1';

/** 统一错误码（错误体 code 字段取值） */
export const ErrorCodes = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

/** 统一错误体（所有非 2xx 响应的结构） */
export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  /** 面向开发者的补充信息，不含敏感数据 */
  details?: unknown;
}
