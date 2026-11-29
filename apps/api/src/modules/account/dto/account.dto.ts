import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

const phoneSchema = z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确');
const codeSchema = z.string().regex(/^\d{6}$/, '验证码为 6 位数字');

/** 注销申请：reason 可选（仅内部记录，不影响流程） */
export const requestDeletionBodySchema = z.object({
  reason: z.string().max(200, 'reason 过长').optional(),
});

/** 撤回注销：注销后无法登录，因此用手机号 + 验证码自助撤回（无需会话） */
export const cancelDeletionBodySchema = z.object({ phone: phoneSchema, code: codeSchema });

export type RequestDeletionBody = z.infer<typeof requestDeletionBodySchema>;
export type CancelDeletionBody = z.infer<typeof cancelDeletionBodySchema>;

/** zod 解析请求体，失败抛 400（统一错误体 VALIDATION_ERROR） */
export function parseAccountBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export const deletionStatuses = ['pending', 'cancelled', 'completed'] as const;

export class DeletionRequestDto {
  @ApiProperty({ description: '注销申请状态', enum: deletionStatuses })
  status!: string;

  @ApiProperty({ description: '申请原因（用户填写，可为 null）', type: String, nullable: true })
  reason!: string | null;

  @ApiProperty({ description: '申请时间（ISO8601）' })
  requestedAt!: string;

  @ApiProperty({ description: '冷却期截止时间（ISO8601，期内可撤回）' })
  coolingOffUntil!: string;

  @ApiProperty({ description: '撤回时间（ISO8601，未撤回为 null）', type: String, nullable: true })
  cancelledAt!: string | null;

  @ApiProperty({
    description: '清理完成时间（ISO8601，未完成为 null）',
    type: String,
    nullable: true,
  })
  completedAt!: string | null;
}

export class DeletionStatusResponseDto {
  @ApiProperty({
    description: '最近一次注销申请（从未申请为 null）',
    type: DeletionRequestDto,
    nullable: true,
  })
  item!: DeletionRequestDto | null;
}

export class CancelDeletionResponseDto {
  @ApiProperty({ description: '是否撤回成功', example: true })
  ok!: boolean;

  @ApiProperty({ description: '原冷却期截止时间（ISO8601）' })
  coolingOffUntil!: string;
}

export class AccountExportDto {
  @ApiProperty({ description: '导出时间（ISO8601）', example: '2026-11-29T00:00:00.000Z' })
  exportedAt!: string;

  @ApiProperty({
    description:
      '按数据域组织的全量数据：profile / identities / sessions / consents / deletionRequests；' +
      '健康与评测数据域（T2.4 建表后）并入同一 sections，不另开接口。会话域不含 refresh 令牌哈希。',
    type: 'object',
    additionalProperties: true,
  })
  sections!: Record<string, unknown>;
}
