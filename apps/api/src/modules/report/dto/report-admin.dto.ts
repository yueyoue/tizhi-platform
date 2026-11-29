import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

import type { AdminReportDetailView, AdminReportView } from '../report.service';

/**
 * 后台快照检索参数（T2.12，需求 §5.1 评测管理）。
 *
 * 时间过滤用 ISO 字符串（Date.parse 可解析即可），非法格式在解析层直接 400；
 * limit 上限 100，offset 非负——避免运营一次拉全库健康数据。
 */
export const adminReportQuerySchema = z.object({
  userId: z.string().min(1).max(64).optional(),
  sessionId: z.string().min(1).max(64).optional(),
  from: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'from 不是合法时间')
    .optional(),
  to: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'to 不是合法时间')
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type AdminReportQueryInput = z.infer<typeof adminReportQuerySchema>;

export class AdminReportSnapshotDto {
  @ApiProperty({ description: '快照 ID' })
  id!: string;

  @ApiProperty({ description: '评测会话 ID' })
  assessmentSessionId!: string;

  @ApiProperty({ description: '用户 ID（内部标识）' })
  userId!: string;

  @ApiProperty({
    description: '用户手机号（服务端脱敏；无手机号身份为 null）',
    type: String,
    nullable: true,
    example: '139****0002',
  })
  userPhoneMasked!: string | null;

  @ApiProperty({ description: '量表版本', example: '0.1.0' })
  scaleVersion!: string;

  @ApiProperty({ description: '映射版本（量表版本 + 映射指纹）' })
  mappingVersion!: string;

  @ApiProperty({ description: '建议库版本', example: '0.1.0' })
  adviceVersion!: string;

  @ApiProperty({ description: '模板版本', example: '1' })
  templateVersion!: string;

  @ApiProperty({ description: 'AI 模型版本', type: String, nullable: true })
  aiModelVersion!: string | null;

  @ApiProperty({ description: '提示词版本', type: String, nullable: true })
  promptVersion!: string | null;

  @ApiProperty({ description: '生成时间（ISO8601）' })
  generatedAt!: string;

  @ApiProperty({ description: '落库时间（ISO8601）' })
  createdAt!: string;
}

export class AdminReportListDto {
  @ApiProperty({ type: [AdminReportSnapshotDto] })
  items!: AdminReportSnapshotDto[];

  @ApiProperty({ description: '符合筛选条件的总数' })
  total!: number;
}

export class AdminReportDetailDto extends AdminReportSnapshotDto {
  @ApiProperty({ description: '渲染后的完整 HTML 快照（含「我的作答」，即作答明细）' })
  html!: string;

  @ApiProperty({ description: '结论副本（判定结果 + 当时命中的建议 entryCode）', type: Object })
  conclusion!: Record<string, unknown>;
}

function toBaseDto(view: AdminReportView): AdminReportSnapshotDto {
  return {
    id: view.id,
    assessmentSessionId: view.assessmentSessionId,
    userId: view.userId,
    userPhoneMasked: view.userPhoneMasked,
    scaleVersion: view.scaleVersion,
    mappingVersion: view.mappingVersion,
    adviceVersion: view.adviceVersion,
    templateVersion: view.templateVersion,
    aiModelVersion: view.aiModelVersion,
    promptVersion: view.promptVersion,
    generatedAt: view.generatedAt.toISOString(),
    createdAt: view.createdAt.toISOString(),
  };
}

export function toAdminReportDto(view: AdminReportView): AdminReportSnapshotDto {
  return toBaseDto(view);
}

export function toAdminReportDetailDto(view: AdminReportDetailView): AdminReportDetailDto {
  return {
    ...toBaseDto(view),
    html: view.html,
    conclusion: view.conclusion as unknown as Record<string, unknown>,
  };
}
