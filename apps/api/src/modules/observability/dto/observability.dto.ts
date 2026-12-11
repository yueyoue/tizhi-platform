import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

import type { ErrorEvent } from '../error-reporter';
import type { MetricsSnapshot, StatusClasses, TopPath } from '../observability-core';

/** 错误查询：limit 限幅 1–200；requestId 用于关联一次人为抛错 */
export const errorQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  requestId: z.string().min(1).max(64).optional(),
  code: z.string().min(1).max(40).optional(),
});

export type ErrorQueryInput = z.infer<typeof errorQuerySchema>;

export function parseErrorQuery(raw: unknown): ErrorQueryInput {
  const result = errorQuerySchema.safeParse(raw ?? {});
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class ErrorEventDtoClass implements ErrorEvent {
  @ApiProperty({ description: '上报事件 id' })
  id!: string;

  @ApiProperty({ description: '事件时间（ISO）' })
  timestamp!: string;

  @ApiProperty({ description: '关联请求 id（响应头 x-request-id）', required: false })
  requestId?: string;

  @ApiProperty({ description: 'HTTP 方法' })
  method!: string;

  @ApiProperty({ description: '请求路径（不含 query）' })
  path!: string;

  @ApiProperty({ description: 'HTTP 状态码' })
  statusCode!: number;

  @ApiProperty({ description: '统一错误码' })
  code!: string;

  @ApiProperty({ description: '异常类型名' })
  errorType!: string;

  @ApiProperty({ description: '对外安全错误信息（不含内部原文）' })
  message!: string;

  @ApiProperty({ description: '请求端类型', required: false })
  client?: string;

  @ApiProperty({ description: '登录用户 id（未登录为空）', required: false })
  userId?: string;
}

export class ErrorEventsResponseDtoClass {
  @ApiProperty({ type: [ErrorEventDtoClass], description: '错误事件（新的在前）' })
  items!: ErrorEventDtoClass[];

  @ApiProperty({ description: '本次返回条数' })
  total!: number;
}

export class StatusClassesDtoClass implements StatusClasses {
  @ApiProperty({ description: '2xx 请求数' })
  success!: number;

  @ApiProperty({ description: '3xx 请求数' })
  redirect!: number;

  @ApiProperty({ description: '4xx 请求数' })
  clientError!: number;

  @ApiProperty({ description: '5xx 请求数' })
  serverError!: number;
}

export class TopPathDtoClass implements TopPath {
  @ApiProperty({ description: 'METHOD 路径' })
  path!: string;

  @ApiProperty({ description: '请求数' })
  count!: number;
}

export class MetricsSnapshotDtoClass implements MetricsSnapshot {
  @ApiProperty({ description: '快照生成时间（ISO）' })
  generatedAt!: string;

  @ApiProperty({ description: '窗口内请求总数' })
  total!: number;

  @ApiProperty({ type: StatusClassesDtoClass, description: '按状态档位分布' })
  statusClasses!: StatusClassesDtoClass;

  @ApiProperty({ description: '5xx 占比（0–1）' })
  errorRate!: number;

  @ApiProperty({ description: '平均耗时（毫秒）' })
  avgLatencyMs!: number;

  @ApiProperty({ description: 'P95 耗时（毫秒）' })
  p95LatencyMs!: number;

  @ApiProperty({ type: [TopPathDtoClass], description: '请求量前 5 的路径' })
  topPaths!: TopPathDtoClass[];
}
