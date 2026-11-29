/**
 * 全站共享常量与错误码。
 *
 * 约束（docs/DEV_PROGRESS.md §2.5 预留项 5）：
 * 全站 API 前缀固定 `/v1`，任何新路由不得使用裸路由。
 */

/** 全站 API 前缀 */
export const API_PREFIX = '/v1';

// 后台 RBAC 权限目录（T1.5，需求 §6.2）：api 守卫与后台前端菜单共用
export * from './rbac';

// 计分与判定（T2.2，需求 §4.1.6）：纯函数，api 与后台预览共用
export * from './scoring';

// 标签映射枚举（T2.3，需求 §4.1.5）：身体部位与每部位标签上限
export * from './labels';

// 建议条目库枚举（T2.5，需求 §4.1.10）：四分区、限额、食材白名单目录标识
export * from './advice';

// AI 输出契约与内容校验（T2.7，需求 §4.1.7 / §8.1）：api 网关与 T2.8 合规引擎共用词库
export * from './ai';

// AI 降级预置文案（T2.7，需求 §4.1.7 失败兜底）：合规内容资产，改动走 PR 评审
export * from './ai-fallback';

// 内容合规规则引擎（T2.8，需求 §4.3.2 / §4.4 / §5.1）：复用 ai.ts 词库，规则 ID C1–C9
export * from './compliance';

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

/** 客户端类型（`x-client` 请求头取值，小程序预留 §2.5-4） */
export const ClientTypes = ['android', 'wxmini', 'web'] as const;
export type ClientType = (typeof ClientTypes)[number];

/** 缺省端（缺少或非法 `x-client` 时的默认值） */
export const DEFAULT_CLIENT_TYPE: ClientType = 'android';

export function isClientType(value: unknown): value is ClientType {
  return typeof value === 'string' && (ClientTypes as readonly string[]).includes(value);
}

/** 统一错误体（所有非 2xx 响应的结构） */
export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  /** 面向开发者的补充信息，不含敏感数据 */
  details?: unknown;
}
