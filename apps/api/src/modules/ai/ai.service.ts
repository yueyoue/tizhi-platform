import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { AiInvocation, AiInvocationStatus, AiPromptVersion, Prisma } from '@prisma/client';
import {
  AI_OUTPUT_SCHEMA_VERSION,
  findUnknownPlaceholders,
  type AiPromptPlaceholder,
} from '@tizhi/shared';
import { createHash } from 'node:crypto';

import { PrismaService } from '../../common/prisma.service';

/** 提示词库标识（一期一套） */
export const AI_PROMPT_CODE = 'default';
/** 提示词版本号格式：1 / 1.1 / 1.1.1 */
export const PROMPT_VERSION_PATTERN = /^\d+(\.\d+){0,2}$/;
/** 候选项里的占位符替换：只认白名单，其余在写入侧就已拒绝 */
export const PROMPT_PLACEHOLDER_ORDER: readonly AiPromptPlaceholder[] = [
  'conclusion',
  'advice',
  'ageBand',
];

export interface AiPromptView {
  version: string;
  status: string;
  systemPrompt: string;
  userTemplate: string;
  outputSchema: string;
  checksum: string;
  note: string | null;
  publishedAt: Date | null;
  createdAt: Date;
}

export interface AiCachePayload {
  interpretation: string;
  adviceBodies: Record<string, string>;
}

export interface AiInvocationView {
  id: string;
  status: AiInvocationStatus;
  provider: string;
  model: string;
  modelVersion: string;
  promptVersion: string;
  cacheHit: boolean;
  reasonCode: string | null;
  latencyMs: number;
  requestSummary: unknown;
  responseRaw: string | null;
  validationErrors: unknown;
  createdAt: Date;
}

export interface AiInvocationQuery {
  status?: AiInvocationStatus;
  promptVersion?: string;
  limit?: number;
  offset?: number;
}

export interface AiHealthView {
  provider: string;
  model: string;
  modelVersion: string;
  promptVersion: string | null;
  windowDays: number;
  invocations: number;
  successRate: number;
  cacheHitRate: number;
  fallbackRate: number;
}

export interface RecordInvocationInput {
  userId?: string | null;
  assessmentSessionId?: string | null;
  reportSnapshotId?: string | null;
  provider: string;
  model: string;
  modelVersion: string;
  promptVersion: string;
  cacheHit?: boolean;
  status: AiInvocationStatus;
  reasonCode?: string | null;
  latencyMs: number;
  inputDigest: string;
  requestSummary: Prisma.InputJsonValue;
  responseRaw?: string | null;
  validationErrors?: Prisma.InputJsonValue | null;
}

/** 提示词指纹：提示词版本冻结的依据（同版本不同内容 = 校验失败，需新建版本） */
export function computePromptChecksum(input: {
  systemPrompt: string;
  userTemplate: string;
  outputSchema?: string;
}): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        systemPrompt: input.systemPrompt,
        userTemplate: input.userTemplate,
        outputSchema: input.outputSchema ?? AI_OUTPUT_SCHEMA_VERSION,
      }),
    )
    .digest('hex');
}

function toPromptView(row: AiPromptVersion): AiPromptView {
  return {
    version: row.version,
    status: row.status,
    systemPrompt: row.systemPrompt,
    userTemplate: row.userTemplate,
    outputSchema: row.outputSchema,
    checksum: row.checksum,
    note: row.note,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
  };
}

function toInvocationView(row: AiInvocation): AiInvocationView {
  return {
    id: row.id,
    status: row.status,
    provider: row.provider,
    model: row.model,
    modelVersion: row.modelVersion,
    promptVersion: row.promptVersion,
    cacheHit: row.cacheHit,
    reasonCode: row.reasonCode,
    latencyMs: row.latencyMs,
    requestSummary: row.requestSummary,
    responseRaw: row.responseRaw,
    validationErrors: row.validationErrors,
    createdAt: row.createdAt,
  };
}

/**
 * AI 网关的持久化侧（T2.7）：提示词版本、结果缓存、调用留痕、健康度。
 *
 * 编排逻辑在 `AiGatewayService`；本服务只管数据与统计，便于单测与复用。
 * 留痕写入 **fail-open**：写失败只记日志，绝不阻断报告生成（§8.2）。
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ---------- 提示词版本 ----------

  async currentPrompt(): Promise<AiPromptView | null> {
    const row = await this.prisma.aiPromptVersion.findFirst({
      where: { code: AI_PROMPT_CODE, status: 'published' },
      orderBy: { publishedAt: 'desc' },
    });
    return row ? toPromptView(row) : null;
  }

  async listPrompts(): Promise<AiPromptView[]> {
    const rows = await this.prisma.aiPromptVersion.findMany({
      where: { code: AI_PROMPT_CODE },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toPromptView);
  }

  async getPrompt(version: string): Promise<AiPromptView> {
    const row = await this.prisma.aiPromptVersion.findUnique({
      where: { code_version: { code: AI_PROMPT_CODE, version } },
    });
    if (!row) {
      throw new NotFoundException('提示词版本不存在');
    }
    return toPromptView(row);
  }

  /** 新建 draft：占位符白名单与版本号格式在此兜底（接口层另有 zod） */
  async createPrompt(input: {
    version: string;
    systemPrompt: string;
    userTemplate: string;
    note?: string;
  }): Promise<AiPromptView> {
    const unknown = findUnknownPlaceholders(input.userTemplate);
    if (unknown.length > 0) {
      // 占位符非法是「输入不合法」，不是版本冲突（409 留给版本号重复）
      throw new BadRequestException(`userTemplate 含非法占位符：${unknown.join(', ')}`);
    }
    const existing = await this.prisma.aiPromptVersion.findUnique({
      where: { code_version: { code: AI_PROMPT_CODE, version: input.version } },
    });
    if (existing) {
      throw new ConflictException('提示词版本号已存在，改动请递增版本');
    }
    const created = await this.prisma.aiPromptVersion.create({
      data: {
        code: AI_PROMPT_CODE,
        version: input.version,
        status: 'draft',
        systemPrompt: input.systemPrompt,
        userTemplate: input.userTemplate,
        outputSchema: AI_OUTPUT_SCHEMA_VERSION,
        checksum: computePromptChecksum(input),
        note: input.note ?? null,
      },
    });
    return toPromptView(created);
  }

  /** 发布：重算指纹并冻结；已发布版本再改 → 409 */
  async publishPrompt(version: string): Promise<AiPromptView> {
    const row = await this.prisma.aiPromptVersion.findUnique({
      where: { code_version: { code: AI_PROMPT_CODE, version } },
    });
    if (!row) {
      throw new NotFoundException('提示词版本不存在');
    }
    if (row.status === 'published') {
      throw new ConflictException('该提示词版本已发布，改动请新建版本');
    }
    const published = await this.prisma.aiPromptVersion.update({
      where: { id: row.id },
      data: {
        status: 'published',
        checksum: computePromptChecksum({
          systemPrompt: row.systemPrompt,
          userTemplate: row.userTemplate,
          outputSchema: row.outputSchema,
        }),
        publishedAt: new Date(),
      },
    });
    return toPromptView(published);
  }

  // ---------- 结果缓存 ----------

  async getCache(cacheKey: string): Promise<AiCachePayload | null> {
    const row = await this.prisma.aiCacheEntry.findUnique({ where: { cacheKey } });
    if (!row) {
      return null;
    }
    if (row.expiresAt.getTime() <= Date.now()) {
      return null;
    }
    await this.prisma.aiCacheEntry.update({
      where: { id: row.id },
      data: {
        hits: { increment: 1 },
        expiresAt: new Date(Date.now() + CACHE_TTL_MS),
      },
    });
    return row.payload as unknown as AiCachePayload;
  }

  async putCache(input: {
    cacheKey: string;
    promptVersion: string;
    modelVersion: string;
    payload: AiCachePayload;
  }): Promise<void> {
    await this.prisma.aiCacheEntry.upsert({
      where: { cacheKey: input.cacheKey },
      create: {
        cacheKey: input.cacheKey,
        promptVersion: input.promptVersion,
        modelVersion: input.modelVersion,
        payload: input.payload as unknown as Prisma.InputJsonValue,
        expiresAt: new Date(Date.now() + CACHE_TTL_MS),
      },
      update: {
        payload: input.payload as unknown as Prisma.InputJsonValue,
        promptVersion: input.promptVersion,
        modelVersion: input.modelVersion,
        expiresAt: new Date(Date.now() + CACHE_TTL_MS),
      },
    });
  }

  /** 清理缓存：`all=true` 清全量，否则只清过期行 */
  async purgeCache(all = false): Promise<number> {
    const result = all
      ? await this.prisma.aiCacheEntry.deleteMany({})
      : await this.prisma.aiCacheEntry.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    return result.count;
  }

  // ---------- 留痕 ----------

  async recordInvocation(input: RecordInvocationInput): Promise<void> {
    try {
      await this.prisma.aiInvocation.create({
        data: {
          userId: input.userId ?? null,
          assessmentSessionId: input.assessmentSessionId ?? null,
          reportSnapshotId: input.reportSnapshotId ?? null,
          provider: input.provider,
          model: input.model,
          modelVersion: input.modelVersion,
          promptVersion: input.promptVersion,
          cacheHit: input.cacheHit ?? false,
          status: input.status,
          reasonCode: input.reasonCode ?? null,
          latencyMs: Math.max(0, Math.round(input.latencyMs)),
          inputDigest: input.inputDigest,
          requestSummary: input.requestSummary,
          responseRaw: input.responseRaw ? input.responseRaw.slice(0, 16 * 1024) : null,
          ...(input.validationErrors ? { validationErrors: input.validationErrors } : {}),
        },
      });
    } catch (error) {
      // fail-open：留痕写失败不能影响报告生成（§8.2），但有日志可追
      this.logger.warn(
        `AI 留痕写入失败：${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async listInvocations(query: AiInvocationQuery = {}): Promise<{
    items: AiInvocationView[];
    total: number;
  }> {
    const where: Prisma.AiInvocationWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.promptVersion ? { promptVersion: query.promptVersion } : {}),
    };
    const take = Math.min(Math.max(query.limit ?? 50, 1), 200);
    const skip = Math.max(query.offset ?? 0, 0);
    const [rows, total] = await Promise.all([
      this.prisma.aiInvocation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.aiInvocation.count({ where }),
    ]);
    return { items: rows.map(toInvocationView), total };
  }

  /** 保留期清理（§8.1 六个月）：供 T5 定时任务调用；DELETE 不受触发器限制 */
  async purgeInvocationsBefore(before: Date): Promise<number> {
    const result = await this.prisma.aiInvocation.deleteMany({
      where: { createdAt: { lt: before } },
    });
    return result.count;
  }

  /** 后台健康度：近 7 日调用量、缓存命中率、降级率 */
  async health(providerInfo: {
    provider: string;
    model: string;
    modelVersion: string;
  }): Promise<AiHealthView> {
    const windowDays = 7;
    const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
    const [prompt, total, success, cacheHit, fallback] = await Promise.all([
      this.currentPrompt(),
      this.prisma.aiInvocation.count({ where: { createdAt: { gte: since } } }),
      this.prisma.aiInvocation.count({ where: { createdAt: { gte: since }, status: 'success' } }),
      this.prisma.aiInvocation.count({
        where: { createdAt: { gte: since }, status: 'success', cacheHit: true },
      }),
      this.prisma.aiInvocation.count({
        where: {
          createdAt: { gte: since },
          status: { in: ['rejected', 'timeout', 'error'] },
        },
      }),
    ]);
    const ratio = (value: number) => (total === 0 ? 0 : Number((value / total).toFixed(4)));
    return {
      provider: providerInfo.provider,
      model: providerInfo.model,
      modelVersion: providerInfo.modelVersion,
      promptVersion: prompt?.version ?? null,
      windowDays,
      invocations: total,
      successRate: ratio(success),
      cacheHitRate: ratio(cacheHit),
      fallbackRate: ratio(fallback),
    };
  }
}

/** 缓存 TTL：30 天（§8.2），命中时滑动续期 */
export const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
