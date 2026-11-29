import { Injectable } from '@nestjs/common';
import type { ComplianceHitLog, Prisma } from '@prisma/client';
import {
  COMPLIANCE_RULESET_VERSION,
  complianceRulesetFingerprint,
  scanComplianceText,
  type ComplianceScene,
} from '@tizhi/shared';
import { createHash } from 'node:crypto';

import { PrismaService } from '../../common/prisma.service';

/** 原文指纹：sha256 前 32 hex（不落原文，只用于同一文本的命中归并） */
export function complianceTextDigest(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 32);
}

export interface ComplianceCheckInput {
  scene: ComplianceScene;
  text: string;
  /** 来源字段名（title / detail / reply…），默认 text */
  field?: string;
  /** 业务对象：product / review / content / report…（复核时回业务表取原文） */
  subjectType?: string;
  subjectId?: string;
  actorId?: string;
  clientType?: string;
}

export interface ComplianceHitView {
  ruleId: string;
  ruleName: string;
  severity: string;
  term: string;
  index: number;
  message: string;
}

export interface ComplianceCheckView {
  verdict: 'pass' | 'block';
  scene: string;
  field: string;
  ruleSetVersion: string;
  ruleSetFingerprint: string;
  textDigest: string;
  textLength: number;
  hits: ComplianceHitView[];
}

export interface ComplianceHitQuery {
  scene?: ComplianceScene;
  ruleId?: string;
  subjectId?: string;
  limit?: number;
  offset?: number;
}

export interface ComplianceStatsQuery {
  days?: number;
  scene?: ComplianceScene;
  ruleId?: string;
  subjectId?: string;
}

export interface ComplianceStatItem {
  key: string;
  count: number;
}

export interface ComplianceStatsView {
  windowDays: number;
  totalHits: number;
  byRule: ComplianceStatItem[];
  byScene: ComplianceStatItem[];
}

/**
 * 合规引擎（T2.8，需求 §4.3.2 / §4.4 / §5.1）。
 *
 * 判定是纯函数（`@tizhi/shared/compliance`），本服务只负责三件事：
 * 1. 计算原文指纹（不落原文）；
 * 2. 命中即写 `compliance_hit_logs`（append-only，写失败即抛错，不留无痕放行）；
 * 3. 给后台提供命中日志与拦截统计。
 */
@Injectable()
export class ComplianceService {
  constructor(private readonly prisma: PrismaService) {}

  async check(input: ComplianceCheckInput): Promise<ComplianceCheckView> {
    const scan = scanComplianceText(input.text, input.scene, { field: input.field });
    const textDigest = complianceTextDigest(input.text);
    const ruleSetFingerprint = complianceRulesetFingerprint();
    const textLength = input.text.length;

    if (scan.hits.length > 0) {
      await this.prisma.complianceHitLog.createMany({
        data: scan.hits.map((hit) => ({
          scene: input.scene,
          ruleId: hit.ruleId,
          ruleName: hit.ruleName,
          severity: hit.severity,
          term: hit.term,
          field: hit.field,
          textDigest,
          textLength,
          ruleSetVersion: COMPLIANCE_RULESET_VERSION,
          ruleSetFingerprint,
          subjectType: input.subjectType ?? null,
          subjectId: input.subjectId ?? null,
          actorId: input.actorId ?? null,
          clientType: input.clientType ?? null,
        })),
      });
    }

    return {
      verdict: scan.verdict,
      scene: scan.scene,
      field: scan.field,
      ruleSetVersion: COMPLIANCE_RULESET_VERSION,
      ruleSetFingerprint,
      textDigest,
      textLength,
      hits: scan.hits.map((hit) => ({
        ruleId: hit.ruleId,
        ruleName: hit.ruleName,
        severity: hit.severity,
        term: hit.term,
        index: hit.index,
        message: hit.message,
      })),
    };
  }

  async listHits(
    query: ComplianceHitQuery = {},
  ): Promise<{ items: ComplianceHitLog[]; total: number }> {
    const where: Prisma.ComplianceHitLogWhereInput = {
      ...(query.scene ? { scene: query.scene } : {}),
      ...(query.ruleId ? { ruleId: query.ruleId } : {}),
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
    };
    const take = Math.min(Math.max(query.limit ?? 50, 1), 200);
    const skip = Math.max(query.offset ?? 0, 0);
    const [items, total] = await Promise.all([
      this.prisma.complianceHitLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.complianceHitLog.count({ where }),
    ]);
    return { items, total };
  }

  /** 拦截统计：窗口内按规则 / 按场景聚合命中行（一行 = 一次「规则 × 词」命中） */
  async stats(query: ComplianceStatsQuery = {}): Promise<ComplianceStatsView> {
    const windowDays = Math.min(Math.max(query.days ?? 7, 1), 90);
    const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
    const where: Prisma.ComplianceHitLogWhereInput = {
      createdAt: { gte: since },
      ...(query.scene ? { scene: query.scene } : {}),
      ...(query.ruleId ? { ruleId: query.ruleId } : {}),
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
    };

    const [totalHits, ruleGroups, sceneGroups] = await Promise.all([
      this.prisma.complianceHitLog.count({ where }),
      this.prisma.complianceHitLog.groupBy({
        by: ['ruleId'],
        where,
        _count: { _all: true },
      }),
      this.prisma.complianceHitLog.groupBy({
        by: ['scene'],
        where,
        _count: { _all: true },
      }),
    ]);

    const byCount = (left: ComplianceStatItem, right: ComplianceStatItem): number =>
      right.count - left.count || left.key.localeCompare(right.key);

    return {
      windowDays,
      totalHits,
      byRule: ruleGroups
        .map((group) => ({ key: group.ruleId, count: group._count._all }))
        .sort(byCount),
      byScene: sceneGroups
        .map((group) => ({ key: group.scene, count: group._count._all }))
        .sort(byCount),
    };
  }
}
