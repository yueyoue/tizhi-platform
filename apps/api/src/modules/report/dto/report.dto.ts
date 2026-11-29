import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

import { REPORT_SECTIONS, type ReportLayout } from '../report-renderer';
import type {
  ReportSnapshotDetailView,
  ReportSnapshotView,
  ReportTemplateView,
} from '../report.service';

/** 版式参数白名单：未知字段直接拒绝（模板只能改版式，不能塞任意内容） */
export const reportLayoutSchema = z
  .object({
    theme: z.enum(['light', 'warm']).optional(),
    showBasicInfo: z.boolean().optional(),
    showHistoryEntry: z.boolean().optional(),
    sectionOrder: z.array(z.enum(REPORT_SECTIONS)).max(REPORT_SECTIONS.length).optional(),
  })
  .strict();

export const reportTemplateCreateSchema = z.object({
  version: z
    .string()
    .regex(/^\d+(\.\d+){0,2}$/, '模板版本号形如 1 / 1.1 / 1.1.1')
    .max(16),
  layout: reportLayoutSchema,
  note: z.string().max(200).optional(),
});

export type ReportTemplateCreateInput = z.infer<typeof reportTemplateCreateSchema>;

export function parseReportBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class ReportSnapshotDto {
  @ApiProperty({ description: '快照 ID' })
  id!: string;

  @ApiProperty({ description: '评测会话 ID' })
  assessmentSessionId!: string;

  @ApiProperty({ description: '量表版本（会话锁定的版本）', example: '0.1.0' })
  scaleVersion!: string;

  @ApiProperty({
    description: '映射版本（量表版本 + 映射内容指纹）',
    example: '0.1.0-1a2b3c4d5e6f',
  })
  mappingVersion!: string;

  @ApiProperty({ description: '建议库版本', example: '0.1.0' })
  adviceVersion!: string;

  @ApiProperty({ description: '模板版本', example: '1' })
  templateVersion!: string;

  @ApiProperty({ description: 'AI 模型版本（T2.7 接入后填充）', type: String, nullable: true })
  aiModelVersion!: string | null;

  @ApiProperty({ description: '提示词版本（T2.7 接入后填充）', type: String, nullable: true })
  promptVersion!: string | null;

  @ApiProperty({ description: '生成时间（ISO8601）' })
  generatedAt!: string;

  @ApiProperty({ description: '落库时间（ISO8601）' })
  createdAt!: string;
}

export class ReportSnapshotDetailDto extends ReportSnapshotDto {
  @ApiProperty({ description: '渲染后的完整 HTML 快照' })
  html!: string;

  @ApiProperty({
    description: '结论副本（判定结果 + 当时命中的建议 entryCode）',
    type: Object,
  })
  conclusion!: Record<string, unknown>;
}

export class ReportListDto {
  @ApiProperty({ type: [ReportSnapshotDto] })
  items!: ReportSnapshotDto[];

  @ApiProperty({ description: '总条数' })
  total!: number;
}

export class ReportTemplateDto {
  @ApiProperty({ description: '模板版本', example: '1' })
  version!: string;

  @ApiProperty({ description: '状态', enum: ['draft', 'published'] })
  status!: string;

  @ApiProperty({ description: '版式参数', type: Object })
  layout!: ReportLayout;

  @ApiProperty({ description: '版式指纹（发布时计算）' })
  checksum!: string;

  @ApiProperty({ description: '备注', type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ description: '发布时间（ISO8601）', type: String, nullable: true })
  publishedAt!: string | null;

  @ApiProperty({ description: '创建时间（ISO8601）' })
  createdAt!: string;
}

export class ReportTemplateListDto {
  @ApiProperty({ type: [ReportTemplateDto] })
  items!: ReportTemplateDto[];
}

// ---------- 视图 → DTO 映射（用户控制器与后台控制器共用） ----------

export function toReportSnapshotDto(view: ReportSnapshotView): ReportSnapshotDto {
  return {
    id: view.id,
    assessmentSessionId: view.assessmentSessionId,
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

export function toReportDetailDto(view: ReportSnapshotDetailView): ReportSnapshotDetailDto {
  return {
    ...toReportSnapshotDto(view),
    html: view.html,
    conclusion: view.conclusion as unknown as Record<string, unknown>,
  };
}

export function toReportTemplateDto(view: ReportTemplateView): ReportTemplateDto {
  return {
    version: view.version,
    status: view.status,
    layout: view.layout,
    checksum: view.checksum,
    note: view.note,
    publishedAt: view.publishedAt ? view.publishedAt.toISOString() : null,
    createdAt: view.createdAt.toISOString(),
  };
}
