import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

import type { AiHealthView, AiInvocationView, AiPromptView } from '../ai.service';

/** 新建提示词（draft）：占位符白名单在服务层再兜一次 */
export const aiPromptCreateSchema = z
  .object({
    version: z
      .string()
      .regex(/^\d+(\.\d+){0,2}$/, '提示词版本号形如 1 / 1.1 / 1.1.1')
      .max(16),
    systemPrompt: z.string().min(1, 'systemPrompt 必填').max(4000),
    userTemplate: z.string().min(1, 'userTemplate 必填').max(4000),
    note: z.string().max(200).optional(),
  })
  .strict();

export type AiPromptCreateInput = z.infer<typeof aiPromptCreateSchema>;

export function parseAiBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class AiPromptDto {
  @ApiProperty({ description: '提示词版本', example: '1' })
  version!: string;

  @ApiProperty({ description: '状态', enum: ['draft', 'published'] })
  status!: string;

  @ApiProperty({ description: '系统约束（角色 + 禁止事项）' })
  systemPrompt!: string;

  @ApiProperty({ description: '用户消息模板（占位符 {{conclusion}}/{{advice}}/{{ageBand}}）' })
  userTemplate!: string;

  @ApiProperty({ description: '输出契约版本', example: 'v1' })
  outputSchema!: string;

  @ApiProperty({ description: '提示词指纹（发布时计算）' })
  checksum!: string;

  @ApiProperty({ description: '备注', type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ description: '发布时间（ISO8601）', type: String, nullable: true })
  publishedAt!: string | null;

  @ApiProperty({ description: '创建时间（ISO8601）' })
  createdAt!: string;
}

export class AiPromptListDto {
  @ApiProperty({ type: [AiPromptDto] })
  items!: AiPromptDto[];
}

export class AiInvocationDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({
    description: '调用结果',
    enum: ['success', 'rejected', 'timeout', 'error'],
  })
  status!: string;

  @ApiProperty({ description: '模型提供方', example: 'mock' })
  provider!: string;

  @ApiProperty({ description: '模型名' })
  model!: string;

  @ApiProperty({ description: '模型版本（落快照 aiModelVersion）' })
  modelVersion!: string;

  @ApiProperty({ description: '提示词版本（落快照 promptVersion）' })
  promptVersion!: string;

  @ApiProperty({ description: '是否缓存命中' })
  cacheHit!: boolean;

  @ApiProperty({ description: '拒绝/失败原因码', type: String, nullable: true })
  reasonCode!: string | null;

  @ApiProperty({ description: '耗时（毫秒）' })
  latencyMs!: number;

  @ApiProperty({ description: '请求摘要（维度码/年龄段/entryCode，不含作答明细）', type: Object })
  requestSummary!: unknown;

  @ApiProperty({ description: '响应原文（截断 16KB）', type: String, nullable: true })
  responseRaw!: string | null;

  @ApiProperty({ description: '校验错误明细', type: Object, nullable: true })
  validationErrors!: unknown;

  @ApiProperty({ description: '调用时间（ISO8601）' })
  createdAt!: string;
}

export class AiInvocationListDto {
  @ApiProperty({ type: [AiInvocationDto] })
  items!: AiInvocationDto[];

  @ApiProperty({ description: '总条数' })
  total!: number;
}

export class AiHealthDto {
  @ApiProperty({ description: '模型提供方' })
  provider!: string;

  @ApiProperty({ description: '模型名' })
  model!: string;

  @ApiProperty({ description: '模型版本' })
  modelVersion!: string;

  @ApiProperty({ description: '当前已发布提示词版本', type: String, nullable: true })
  promptVersion!: string | null;

  @ApiProperty({ description: '统计窗口（天）' })
  windowDays!: number;

  @ApiProperty({ description: '窗口内调用数' })
  invocations!: number;

  @ApiProperty({ description: '通过校验率（含缓存命中）' })
  successRate!: number;

  @ApiProperty({ description: '缓存命中率' })
  cacheHitRate!: number;

  @ApiProperty({ description: '降级率（rejected + timeout + error）' })
  fallbackRate!: number;
}

export class AiCachePurgeDto {
  @ApiProperty({ description: '删除的缓存条数' })
  deleted!: number;
}

export function toAiPromptDto(view: AiPromptView): AiPromptDto {
  return {
    version: view.version,
    status: view.status,
    systemPrompt: view.systemPrompt,
    userTemplate: view.userTemplate,
    outputSchema: view.outputSchema,
    checksum: view.checksum,
    note: view.note,
    publishedAt: view.publishedAt ? view.publishedAt.toISOString() : null,
    createdAt: view.createdAt.toISOString(),
  };
}

export function toAiInvocationDto(view: AiInvocationView): AiInvocationDto {
  return {
    id: view.id,
    status: view.status,
    provider: view.provider,
    model: view.model,
    modelVersion: view.modelVersion,
    promptVersion: view.promptVersion,
    cacheHit: view.cacheHit,
    reasonCode: view.reasonCode,
    latencyMs: view.latencyMs,
    requestSummary: view.requestSummary,
    responseRaw: view.responseRaw,
    validationErrors: view.validationErrors,
    createdAt: view.createdAt.toISOString(),
  };
}

export function toAiHealthDto(view: AiHealthView): AiHealthDto {
  return {
    provider: view.provider,
    model: view.model,
    modelVersion: view.modelVersion,
    promptVersion: view.promptVersion,
    windowDays: view.windowDays,
    invocations: view.invocations,
    successRate: view.successRate,
    cacheHitRate: view.cacheHitRate,
    fallbackRate: view.fallbackRate,
  };
}
