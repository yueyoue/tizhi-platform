import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  ADVICE_LIBRARY_CODE,
  ADVICE_PARTITIONS,
  ADVICE_PARTITION_LABELS,
  type ScoringResult,
} from '@tizhi/shared';
import { createHash } from 'node:crypto';

import { maskPhone } from '../../common/masking';
import { PrismaService } from '../../common/prisma.service';
import { AiGatewayService } from '../ai/ai-gateway.service';
import { LabelService } from '../scale/label.service';
import {
  assertReportInvariants,
  computeTemplateChecksum,
  conclusionHeadline,
  renderReport,
  renderShareCard,
  type ReportAdviceGroup,
  type ReportAnswerRow,
  type ReportLayout,
} from './report-renderer';

/** 模板库 code：与建议库/量表同款「单库多版本」结构 */
export const REPORT_TEMPLATE_CODE = 'default';
/** 模板版本号格式：1 / 1.1 / 1.1.1（版式变更必须递增） */
export const TEMPLATE_VERSION_PATTERN = /^\d+(\.\d+){0,2}$/;

/** 快照内的结论副本：判定结果 + 当时命中的建议 entryCode + AI 改写来源（回溯「报告当时引用了什么」） */
export interface ReportConclusionSnapshot {
  scoring: ScoringResult;
  adviceEntryCodes: string[];
  ai: {
    source: 'ai' | 'fallback';
    modelVersion: string;
    promptVersion: string;
    cacheHit: boolean;
  };
}

export interface ReportSnapshotView {
  id: string;
  assessmentSessionId: string;
  scaleVersion: string;
  mappingVersion: string;
  adviceVersion: string;
  templateVersion: string;
  aiModelVersion: string | null;
  promptVersion: string | null;
  generatedAt: Date;
  createdAt: Date;
}

export interface ReportSnapshotDetailView extends ReportSnapshotView {
  html: string;
  conclusion: ReportConclusionSnapshot;
}

/** 后台快照检索参数（T2.12）：时间用 ISO 字符串，服务层再转 Date */
export interface AdminReportQuery {
  userId?: string;
  sessionId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

/** 后台快照列表项：比本人视图多用户标识（手机号只给掩码） */
export interface AdminReportView extends ReportSnapshotView {
  userId: string;
  userPhoneMasked: string | null;
}

/** 后台快照明细：含 HTML（作答明细已渲染在「我的作答」） */
export interface AdminReportDetailView extends ReportSnapshotDetailView {
  userId: string;
  userPhoneMasked: string | null;
}

export interface ReportTemplateView {
  version: string;
  status: string;
  layout: ReportLayout;
  checksum: string;
  note: string | null;
  publishedAt: Date | null;
  createdAt: Date;
}

type SnapshotRow = {
  id: string;
  assessmentSessionId: string;
  scaleVersion: string;
  mappingVersion: string;
  adviceVersion: string;
  templateVersion: string;
  aiModelVersion: string | null;
  promptVersion: string | null;
  conclusion: unknown;
  html: string;
  generatedAt: Date;
  createdAt: Date;
};

function toSnapshotView(row: SnapshotRow): ReportSnapshotView {
  return {
    id: row.id,
    assessmentSessionId: row.assessmentSessionId,
    scaleVersion: row.scaleVersion,
    mappingVersion: row.mappingVersion,
    adviceVersion: row.adviceVersion,
    templateVersion: row.templateVersion,
    aiModelVersion: row.aiModelVersion,
    promptVersion: row.promptVersion,
    generatedAt: row.generatedAt,
    createdAt: row.createdAt,
  };
}

function toDetailView(row: SnapshotRow): ReportSnapshotDetailView {
  return {
    ...toSnapshotView(row),
    html: row.html,
    conclusion: row.conclusion as ReportConclusionSnapshot,
  };
}

/** 作答回看（T2.10）：按会话锁定的量表版本把题序映射成「题干 + 选项文案」，非法/缺项跳过 */
function answerRowsOf(
  answersJson: unknown,
  questions: Array<{
    seq: number;
    stem: string;
    options: Array<{ value: number; label: string }>;
  }>,
): ReportAnswerRow[] {
  if (!answersJson || typeof answersJson !== 'object') {
    return [];
  }
  const raw = answersJson as Record<string, unknown>;
  const rows: ReportAnswerRow[] = [];
  for (const question of questions) {
    const value = Number(raw[String(question.seq)]);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      continue;
    }
    const label = question.options.find((option) => option.value === value)?.label;
    rows.push({
      seq: question.seq,
      question: question.stem,
      value,
      label: label ?? `${value} 分`,
    });
  }
  return rows;
}

/**
 * 报告渲染与快照（T2.6，需求 §4.1.9 / §4.1.11，验收 A2 / A6 / A19）。
 *
 * 约束：
 * - 只有已提交的会话能出报告（未提交 409），且只能本人会话（他人 404）；
 * - 快照一次渲染一条、只追加：同会话同模板版本幂等返回同一条；模板升级后另存新快照，旧快照不动（A6）；
 * - 四个版本号（量表/映射/建议库/模板）落在快照行上，AI 侧版本字段预留给 T2.7；
 * - 映射按**会话锁定的量表版本**取，不用「当前版本」，否则历史会话会读到新映射。
 */
@Injectable()
export class ReportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly labels: LabelService,
    private readonly ai: AiGatewayService,
  ) {}

  private async getOwnedSession(userId: string, id: string) {
    const session = await this.prisma.assessmentSession.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        result: true,
        answers: true,
        versionId: true,
        version: { select: { version: true } },
      },
    });
    if (!session || session.userId !== userId) {
      throw new NotFoundException('评测会话不存在');
    }
    return session;
  }

  private async currentTemplate() {
    const template = await this.prisma.reportTemplate.findFirst({
      where: { code: REPORT_TEMPLATE_CODE, status: 'published' },
      orderBy: { publishedAt: 'desc' },
    });
    if (!template) {
      throw new NotFoundException('尚未发布报告模板');
    }
    return template;
  }

  /** 映射版本号 = 会话量表版本 + 映射内容指纹（T2.3 的映射按量表版本隔离、无独立版本号） */
  private async mappingVersionOf(versionId: string, scaleVersion: string): Promise<string> {
    const mappings = await this.labels.listMappingsByVersion(versionId);
    const canonical = mappings.map((item) => ({
      seq: item.seq,
      dimension: item.dimension,
      bodyPart: item.bodyPart,
      phraseCode: item.phraseCode,
    }));
    const fingerprint = createHash('sha256')
      .update(JSON.stringify(canonical))
      .digest('hex')
      .slice(0, 12);
    return `${scaleVersion}-${fingerprint}`;
  }

  /** 当前发布建议库：按命中体质过滤（通用条目全包含），四分区固定顺序 */
  private async adviceFor(dimensions: Set<string>): Promise<{
    version: string;
    groups: ReportAdviceGroup[];
    entryCodes: string[];
    entries: { entryCode: string; body: string }[];
  }> {
    const version = await this.prisma.adviceVersion.findFirst({
      where: { code: ADVICE_LIBRARY_CODE, status: 'published' },
      orderBy: { publishedAt: 'desc' },
      include: { entries: { orderBy: [{ sortOrder: 'asc' }, { entryCode: 'asc' }] } },
    });
    if (!version) {
      throw new NotFoundException('尚未发布建议条目库');
    }

    const foodCodes = [...new Set(version.entries.flatMap((entry) => entry.foodCodes))];
    const foods =
      foodCodes.length > 0
        ? await this.prisma.foodItem.findMany({ where: { code: { in: foodCodes } } })
        : [];
    const foodNames = new Map(foods.map((food) => [food.code, food.name]));

    const hit = version.entries.filter(
      (entry) =>
        entry.suitableDimensions.length === 0 ||
        entry.suitableDimensions.some((dimension) => dimensions.has(dimension)),
    );

    return {
      version: version.version,
      entryCodes: hit.map((entry) => entry.entryCode),
      entries: hit.map((entry) => ({ entryCode: entry.entryCode, body: entry.body })),
      groups: ADVICE_PARTITIONS.map((partition) => ({
        partition,
        label: ADVICE_PARTITION_LABELS[partition],
        entries: hit
          .filter((entry) => entry.partition === partition)
          .map((entry) => ({
            entryCode: entry.entryCode,
            title: entry.title,
            body: entry.body,
            foods: entry.foodCodes.map((code) => ({ name: foodNames.get(code) ?? code })),
          })),
      })),
    };
  }

  /** 渲染并落快照；同会话同模板版本重复请求返回同一条（幂等） */
  async createSnapshot(userId: string, sessionId: string): Promise<ReportSnapshotDetailView> {
    const session = await this.getOwnedSession(userId, sessionId);
    if (session.status !== 'submitted' || !session.result) {
      throw new ConflictException('会话尚未提交，无法生成报告');
    }

    const template = await this.currentTemplate();
    const where = {
      assessmentSessionId_templateVersion: {
        assessmentSessionId: sessionId,
        templateVersion: template.version,
      },
    };

    const existing = await this.prisma.reportSnapshot.findUnique({ where });
    if (existing) {
      return toDetailView(existing);
    }

    const conclusion = session.result as unknown as ScoringResult;
    const dimensions = new Set<string>([
      ...(conclusion.primary ? [conclusion.primary.dimension] : []),
      ...conclusion.concurrent.map((item) => item.dimension),
    ]);

    const [mappingVersion, advice, labels, questions] = await Promise.all([
      this.mappingVersionOf(session.versionId, session.version.version),
      this.adviceFor(dimensions),
      this.labels.listGroupedForVersion(session.versionId),
      // 作答回看（T2.10）：题干与选项按会话锁定的量表版本取，历史会话不会读到新题库
      this.prisma.scaleQuestion.findMany({
        where: { versionId: session.versionId },
        orderBy: { seq: 'asc' },
        select: {
          seq: true,
          stem: true,
          options: { select: { value: true, label: true } },
        },
      }),
    ]);

    // T2.7：先尝试 AI 改写。网关内部保证任何失败都回落预置文案（不抛错，§8.2）
    const ai = await this.ai.rewrite({
      userId,
      assessmentSessionId: sessionId,
      conclusion,
      advice: advice.entries,
      adviceVersion: advice.version,
      templateVersion: template.version,
    });

    const generatedAt = new Date();
    const html = renderReport({
      layout: template.layout as ReportLayout,
      versions: {
        scale: session.version.version,
        mapping: mappingVersion,
        advice: advice.version,
        template: template.version,
        aiModel: ai.modelVersion,
        prompt: ai.promptVersion,
      },
      generatedAt,
      conclusion,
      labels,
      advice: advice.groups,
      answers: answerRowsOf(session.answers, questions),
      ai: {
        interpretation: ai.interpretation,
        adviceBodies: ai.adviceBodies,
        source: ai.source,
      },
    });
    assertReportInvariants(html);

    const snapshotConclusion: ReportConclusionSnapshot = {
      scoring: conclusion,
      adviceEntryCodes: advice.entryCodes,
      ai: {
        source: ai.source,
        modelVersion: ai.modelVersion,
        promptVersion: ai.promptVersion,
        cacheHit: ai.cacheHit,
      },
    };

    try {
      const created = await this.prisma.reportSnapshot.create({
        data: {
          userId,
          assessmentSessionId: sessionId,
          scaleVersion: session.version.version,
          mappingVersion,
          adviceVersion: advice.version,
          templateVersion: template.version,
          aiModelVersion: ai.modelVersion,
          promptVersion: ai.promptVersion,
          conclusion: snapshotConclusion as unknown as Prisma.InputJsonValue,
          html,
          generatedAt,
        },
      });
      return toDetailView(created);
    } catch (error) {
      // 并发双请求：唯一键冲突时读回已落库的那条（幂等，不重复渲染）
      const raced = await this.prisma.reportSnapshot.findUnique({ where });
      if (raced) {
        return toDetailView(raced);
      }
      throw error;
    }
  }

  /** 会话最新报告（按当前模板生成过的那条） */
  async latest(userId: string, sessionId: string): Promise<ReportSnapshotDetailView> {
    await this.getOwnedSession(userId, sessionId);
    const row = await this.prisma.reportSnapshot.findFirst({
      where: { assessmentSessionId: sessionId },
      orderBy: [{ generatedAt: 'desc' }, { createdAt: 'desc' }],
    });
    if (!row) {
      throw new NotFoundException('尚未生成报告，请先请求生成');
    }
    return toDetailView(row);
  }

  /**
   * 分享卡 HTML（T5.2）：从已落库快照的结论与版本实时渲染，与报告页共用同一标识函数。
   * 只读、不落新快照、不重算判定——历史快照的分享卡随其结论固定，不随模板升级漂移。
   */
  shareCardOf(detail: ReportSnapshotDetailView): string {
    const html = renderShareCard({
      headline: conclusionHeadline(detail.conclusion.scoring),
      generatedAt: detail.generatedAt,
      versions: {
        scale: detail.scaleVersion,
        mapping: detail.mappingVersion,
        advice: detail.adviceVersion,
        template: detail.templateVersion,
      },
    });
    assertReportInvariants(html);
    return html;
  }

  /** 本人历史快照列表（只返回元信息，不含 HTML 正文） */
  async list(
    userId: string,
    limit?: number,
    offset?: number,
  ): Promise<{ items: ReportSnapshotView[]; total: number }> {
    const take = Math.min(Math.max(limit ?? 20, 1), 100);
    const skip = Math.max(offset ?? 0, 0);
    const [rows, total] = await Promise.all([
      this.prisma.reportSnapshot.findMany({
        where: { userId },
        orderBy: [{ generatedAt: 'desc' }, { createdAt: 'desc' }],
        take,
        skip,
      }),
      this.prisma.reportSnapshot.count({ where: { userId } }),
    ]);
    return { items: rows.map(toSnapshotView), total };
  }

  async getById(userId: string, snapshotId: string): Promise<ReportSnapshotDetailView> {
    const row = await this.prisma.reportSnapshot.findUnique({ where: { id: snapshotId } });
    if (!row || row.userId !== userId) {
      throw new NotFoundException('报告快照不存在');
    }
    return toDetailView(row);
  }

  // ---------- 后台快照检索（T2.12，§5.1 评测管理） ----------

  /** 后台检索：按用户/会话/时间窗过滤；列表不含 HTML，手机号服务端脱敏 */
  async listForAdmin(
    query: AdminReportQuery = {},
  ): Promise<{ items: AdminReportView[]; total: number }> {
    const from = query.from ? new Date(query.from) : undefined;
    const to = query.to ? new Date(query.to) : undefined;
    const where: Prisma.ReportSnapshotWhereInput = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.sessionId ? { assessmentSessionId: query.sessionId } : {}),
      ...(from || to
        ? {
            generatedAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
    };
    const take = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const skip = Math.max(query.offset ?? 0, 0);
    const [rows, total] = await Promise.all([
      this.prisma.reportSnapshot.findMany({
        where,
        orderBy: [{ generatedAt: 'desc' }, { createdAt: 'desc' }],
        take,
        skip,
      }),
      this.prisma.reportSnapshot.count({ where }),
    ]);
    const phones = await this.phoneMapOf([...new Set(rows.map((row) => row.userId))]);
    return {
      items: rows.map((row) => ({
        ...toSnapshotView(row),
        userId: row.userId,
        userPhoneMasked: phones.get(row.userId) ?? null,
      })),
      total,
    };
  }

  /** 后台快照明细：含 HTML（「我的作答」已把作答明细渲染在正文里） */
  async getForAdmin(snapshotId: string): Promise<AdminReportDetailView> {
    const row = await this.prisma.reportSnapshot.findUnique({ where: { id: snapshotId } });
    if (!row) {
      throw new NotFoundException('报告快照不存在');
    }
    const phones = await this.phoneMapOf([row.userId]);
    return {
      ...toDetailView(row),
      userId: row.userId,
      userPhoneMasked: phones.get(row.userId) ?? null,
    };
  }

  /** 手机号批量脱敏（后台出参只给掩码；无手机号身份为 null） */
  private async phoneMapOf(userIds: string[]): Promise<Map<string, string>> {
    if (userIds.length === 0) {
      return new Map();
    }
    const rows = await this.prisma.identity.findMany({
      where: { userId: { in: userIds }, provider: 'phone' },
      select: { userId: true, externalId: true },
    });
    return new Map(rows.map((row) => [row.userId, maskPhone(row.externalId)]));
  }

  // ---------- 模板管理（后台） ----------

  async listTemplates(): Promise<ReportTemplateView[]> {
    const rows = await this.prisma.reportTemplate.findMany({
      where: { code: REPORT_TEMPLATE_CODE },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => ({
      version: row.version,
      status: row.status,
      layout: row.layout as ReportLayout,
      checksum: row.checksum,
      note: row.note,
      publishedAt: row.publishedAt,
      createdAt: row.createdAt,
    }));
  }

  async getTemplate(version: string): Promise<ReportTemplateView> {
    const row = await this.prisma.reportTemplate.findUnique({
      where: { code_version: { code: REPORT_TEMPLATE_CODE, version } },
    });
    if (!row) {
      throw new NotFoundException('报告模板版本不存在');
    }
    return {
      version: row.version,
      status: row.status,
      layout: row.layout as ReportLayout,
      checksum: row.checksum,
      note: row.note,
      publishedAt: row.publishedAt,
      createdAt: row.createdAt,
    };
  }

  async createTemplate(
    version: string,
    layout: ReportLayout,
    note?: string,
  ): Promise<ReportTemplateView> {
    const existing = await this.prisma.reportTemplate.findUnique({
      where: { code_version: { code: REPORT_TEMPLATE_CODE, version } },
    });
    if (existing) {
      throw new ConflictException('模板版本号已存在，版式变更请递增版本');
    }
    const created = await this.prisma.reportTemplate.create({
      data: {
        code: REPORT_TEMPLATE_CODE,
        version,
        status: 'draft',
        layout: layout as Prisma.InputJsonValue,
        checksum: computeTemplateChecksum(layout),
        note: note ?? null,
      },
    });
    return {
      version: created.version,
      status: created.status,
      layout: created.layout as ReportLayout,
      checksum: created.checksum,
      note: created.note,
      publishedAt: created.publishedAt,
      createdAt: created.createdAt,
    };
  }

  /** 发布模板：计算版式指纹并冻结；已发布版本不可重发（版式变更必须新建版本） */
  async publishTemplate(version: string): Promise<ReportTemplateView> {
    const row = await this.prisma.reportTemplate.findUnique({
      where: { code_version: { code: REPORT_TEMPLATE_CODE, version } },
    });
    if (!row) {
      throw new NotFoundException('报告模板版本不存在');
    }
    if (row.status === 'published') {
      throw new ConflictException('该模板版本已发布，版式变更请新建版本');
    }
    const layout = row.layout as ReportLayout;
    const published = await this.prisma.reportTemplate.update({
      where: { id: row.id },
      data: {
        status: 'published',
        checksum: computeTemplateChecksum(layout),
        publishedAt: new Date(),
      },
    });
    return {
      version: published.version,
      status: published.status,
      layout: published.layout as ReportLayout,
      checksum: published.checksum,
      note: published.note,
      publishedAt: published.publishedAt,
      createdAt: published.createdAt,
    };
  }
}
