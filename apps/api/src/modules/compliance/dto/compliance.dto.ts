import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  COMPLIANCE_RULE_IDS,
  COMPLIANCE_RULES,
  COMPLIANCE_RULESET_VERSION,
  COMPLIANCE_SCENES,
  COMPLIANCE_SCENE_LABELS,
  complianceRulesetFingerprint,
  type ComplianceScene,
} from '@tizhi/shared';
import { z } from 'zod';

import type {
  ComplianceCheckView,
  ComplianceStatsView,
  ComplianceStatItem,
  ComplianceHitView,
} from '../compliance.service';

/** 预检请求体：场景 + 文本（20000 字上限）+ 可选的来源/业务对象 */
export const complianceCheckBodySchema = z.object({
  scene: z.enum(COMPLIANCE_SCENES),
  text: z.string().min(1, 'text 必填').max(20000, 'text 不得超过 20000 字'),
  field: z.string().min(1).max(64).optional(),
  subjectType: z.string().min(1).max(32).optional(),
  subjectId: z.string().min(1).max(64).optional(),
});

/** T5.1 客服话术预检：场景由服务端固定为 cs_reply，调用方只能提交话术与业务对象 ID */
export const csReplyCheckSchema = z
  .object({
    text: z.string().min(1, 'text 必填').max(20000, 'text 不得超过 20000 字'),
    subjectId: z.string().min(1).max(64).optional(),
  })
  .strict();

export type CsReplyCheckBody = z.infer<typeof csReplyCheckSchema>;

export const complianceHitQuerySchema = z.object({
  scene: z.enum(COMPLIANCE_SCENES).optional(),
  ruleId: z.enum(COMPLIANCE_RULE_IDS).optional(),
  subjectId: z.string().min(1).max(64).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export const complianceStatsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).optional(),
  scene: z.enum(COMPLIANCE_SCENES).optional(),
  ruleId: z.enum(COMPLIANCE_RULE_IDS).optional(),
  subjectId: z.string().min(1).max(64).optional(),
});

export type ComplianceCheckBody = z.infer<typeof complianceCheckBodySchema>;
export type ComplianceHitQueryInput = z.infer<typeof complianceHitQuerySchema>;
export type ComplianceStatsQueryInput = z.infer<typeof complianceStatsQuerySchema>;

/** zod 解析请求体/查询串，失败抛 400（统一错误体 VALIDATION_ERROR） */
export function parseComplianceBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class ComplianceCheckRequestDto {
  @ApiProperty({ description: '合规场景', enum: COMPLIANCE_SCENES })
  scene!: string;

  @ApiProperty({ description: '待校验文案（1–20000 字，原文不落库）' })
  text!: string;

  @ApiPropertyOptional({ description: '来源字段名，如 title / detail / reply' })
  field?: string;

  @ApiPropertyOptional({ description: '业务对象类型，如 product / review / content' })
  subjectType?: string;

  @ApiPropertyOptional({ description: '业务对象 ID（复核时按它回业务表取原文）' })
  subjectId?: string;
}

export class CsReplyCheckRequestDto {
  @ApiProperty({ description: '客服话术原文（1–20000 字，原文不落库）' })
  text!: string;

  @ApiPropertyOptional({ description: '工单/订单等业务对象 ID（用于命中记录复核）' })
  subjectId?: string;
}

export class ComplianceHitDto {
  @ApiProperty({ description: '规则 ID', enum: COMPLIANCE_RULE_IDS })
  ruleId!: string;

  @ApiProperty({ description: '规则中文名', example: '脏腑功能/养生功效' })
  ruleName!: string;

  @ApiProperty({ description: '严重级别：block 命中即拦截', example: 'block' })
  severity!: string;

  @ApiProperty({ description: '命中的词或正则片段', example: '祛湿' })
  term!: string;

  @ApiProperty({ description: '在原文中的起始位置', example: 6 })
  index!: number;

  @ApiProperty({ description: '命中说明（规则 ID + 规则名 + 命中词）' })
  message!: string;
}

export class ComplianceCheckResultDto {
  @ApiProperty({ description: '放行或拦截', enum: ['pass', 'block'] })
  verdict!: string;

  @ApiProperty({ description: '场景', enum: COMPLIANCE_SCENES })
  scene!: string;

  @ApiProperty({ description: '来源字段名', example: 'text' })
  field!: string;

  @ApiProperty({ description: '规则集版本（词库变更必须递增）', example: '2026.11.1' })
  ruleSetVersion!: string;

  @ApiProperty({ description: '规则集指纹（规则目录 + 全部词表）', example: '3f6a1c02' })
  ruleSetFingerprint!: string;

  @ApiProperty({ description: '原文 sha256 前 32 hex（不存原文）' })
  textDigest!: string;

  @ApiProperty({ description: '原文长度（字符数）', example: 9 })
  textLength!: number;

  @ApiProperty({ type: [ComplianceHitDto] })
  hits!: ComplianceHitDto[];
}

export class ComplianceSceneDto {
  @ApiProperty({ description: '场景 code', enum: COMPLIANCE_SCENES })
  scene!: string;

  @ApiProperty({ description: '场景中文名', example: '商品标题' })
  label!: string;
}

export class ComplianceRuleDto {
  @ApiProperty({ description: '规则 ID', enum: COMPLIANCE_RULE_IDS })
  id!: string;

  @ApiProperty({ description: '规则中文名' })
  name!: string;

  @ApiProperty({ description: '规则说明（含需求依据）' })
  description!: string;

  @ApiProperty({ description: '严重级别', example: 'block' })
  severity!: string;

  @ApiProperty({ description: '适用场景', type: [String], enum: COMPLIANCE_SCENES })
  scenes!: string[];
}

export class ComplianceRuleListDto {
  @ApiProperty({ description: '规则集版本', example: '2026.11.1' })
  ruleSetVersion!: string;

  @ApiProperty({ description: '规则集指纹', example: '3f6a1c02' })
  ruleSetFingerprint!: string;

  @ApiProperty({ type: [ComplianceSceneDto] })
  scenes!: ComplianceSceneDto[];

  @ApiProperty({ type: [ComplianceRuleDto] })
  rules!: ComplianceRuleDto[];
}

export class ComplianceHitLogDto {
  @ApiProperty({ description: '命中记录 ID' })
  id!: string;

  @ApiProperty({ description: '场景', enum: COMPLIANCE_SCENES })
  scene!: string;

  @ApiProperty({ description: '规则 ID', enum: COMPLIANCE_RULE_IDS })
  ruleId!: string;

  @ApiProperty({ description: '规则中文名' })
  ruleName!: string;

  @ApiProperty({ description: '严重级别' })
  severity!: string;

  @ApiProperty({ description: '命中的词' })
  term!: string;

  @ApiProperty({ description: '来源字段名' })
  field!: string;

  @ApiProperty({ description: '原文指纹（不存原文）' })
  textDigest!: string;

  @ApiProperty({ description: '原文长度' })
  textLength!: number;

  @ApiProperty({ description: '业务对象类型', type: String, nullable: true })
  subjectType!: string | null;

  @ApiProperty({ description: '业务对象 ID', type: String, nullable: true })
  subjectId!: string | null;

  @ApiProperty({ description: '操作人 user_id', type: String, nullable: true })
  actorId!: string | null;

  @ApiProperty({ description: '端类型', type: String, nullable: true })
  clientType!: string | null;

  @ApiProperty({ description: '规则集版本' })
  ruleSetVersion!: string;

  @ApiProperty({ description: '发生时间（ISO 8601）' })
  createdAt!: string;
}

export class ComplianceHitLogListDto {
  @ApiProperty({ type: [ComplianceHitLogDto] })
  items!: ComplianceHitLogDto[];

  @ApiProperty({ description: '符合筛选条件的总数' })
  total!: number;
}

export class ComplianceStatItemDto {
  @ApiProperty({ description: '规则 ID 或场景 code' })
  key!: string;

  @ApiProperty({ description: '命中行数', example: 3 })
  count!: number;
}

export class ComplianceStatsDto {
  @ApiProperty({ description: '统计窗口（天）', example: 7 })
  windowDays!: number;

  @ApiProperty({ description: '窗口内命中行数合计' })
  totalHits!: number;

  @ApiProperty({ type: [ComplianceStatItemDto] })
  byRule!: ComplianceStatItemDto[];

  @ApiProperty({ type: [ComplianceStatItemDto] })
  byScene!: ComplianceStatItemDto[];
}

/** 规则目录（后台只读；词库是代码资产，改动走 PR） */
export function toRuleListDto(): ComplianceRuleListDto {
  return {
    ruleSetVersion: COMPLIANCE_RULESET_VERSION,
    ruleSetFingerprint: complianceRulesetFingerprint(),
    scenes: COMPLIANCE_SCENES.map((scene: ComplianceScene) => ({
      scene,
      label: COMPLIANCE_SCENE_LABELS[scene],
    })),
    rules: COMPLIANCE_RULES.map((rule) => ({
      id: rule.id,
      name: rule.name,
      description: rule.description,
      severity: rule.severity,
      scenes: [...rule.scenes],
    })),
  };
}

export function toCheckDto(view: ComplianceCheckView): ComplianceCheckResultDto {
  return {
    verdict: view.verdict,
    scene: view.scene,
    field: view.field,
    ruleSetVersion: view.ruleSetVersion,
    ruleSetFingerprint: view.ruleSetFingerprint,
    textDigest: view.textDigest,
    textLength: view.textLength,
    hits: view.hits.map((hit: ComplianceHitView) => ({
      ruleId: hit.ruleId,
      ruleName: hit.ruleName,
      severity: hit.severity,
      term: hit.term,
      index: hit.index,
      message: hit.message,
    })),
  };
}

export function toHitLogDto(row: {
  id: string;
  scene: string;
  ruleId: string;
  ruleName: string;
  severity: string;
  term: string;
  field: string;
  textDigest: string;
  textLength: number;
  subjectType: string | null;
  subjectId: string | null;
  actorId: string | null;
  clientType: string | null;
  ruleSetVersion: string;
  createdAt: Date;
}): ComplianceHitLogDto {
  return {
    id: row.id,
    scene: row.scene,
    ruleId: row.ruleId,
    ruleName: row.ruleName,
    severity: row.severity,
    term: row.term,
    field: row.field,
    textDigest: row.textDigest,
    textLength: row.textLength,
    subjectType: row.subjectType,
    subjectId: row.subjectId,
    actorId: row.actorId,
    clientType: row.clientType,
    ruleSetVersion: row.ruleSetVersion,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toStatsDto(view: ComplianceStatsView): ComplianceStatsDto {
  return {
    windowDays: view.windowDays,
    totalHits: view.totalHits,
    byRule: view.byRule.map((item: ComplianceStatItem) => ({ ...item })),
    byScene: view.byScene.map((item: ComplianceStatItem) => ({ ...item })),
  };
}
