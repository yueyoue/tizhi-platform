import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AdvicePartition, ConstitutionDimension, Prisma } from '@prisma/client';
import {
  ADVICE_LIBRARY_CODE,
  ADVICE_LIMITS,
  ADVICE_PARTITIONS,
  ADVICE_PARTITION_LABELS,
  CONSTITUTION_DIMENSIONS,
} from '@tizhi/shared';
import { createHash } from 'node:crypto';

import { PrismaService } from '../../common/prisma.service';

export interface FoodView {
  code: string;
  name: string;
  category: string | null;
}

export interface AdviceEntryView {
  id: string;
  entryCode: string;
  partition: AdvicePartition;
  title: string;
  body: string;
  foods: FoodView[];
  suitableDimensions: string[];
  sortOrder: number;
}

export interface AdvicePartitionView {
  partition: AdvicePartition;
  label: string;
  entries: AdviceEntryView[];
}

export interface AdviceLibraryView {
  version: string;
  partitions: AdvicePartitionView[];
}

export interface AdviceVersionView {
  version: string;
  status: string;
  note: string | null;
  entryCount: number;
  publishedAt: Date | null;
}

export interface AdviceEntryInput {
  version: string;
  entryCode: string;
  partition: AdvicePartition;
  title: string;
  body: string;
  foodCodes?: string[];
  suitableDimensions?: ConstitutionDimension[];
  sortOrder?: number;
}

/** 建议区禁用项的结构层兜底（真正的疗效词拦截在 T2.8 合规引擎） */
const URL_PATTERN = /(https?:\/\/|www\.)/i;
const DOSAGE_PATTERN = /\d+(\.\d+)?\s*(g|mg|克|千克|ml|毫升|钱|两|片|粒)\b?/i;
const TREATMENT_PATTERN = /疗程|处方|方剂/;

interface EntryRow {
  id: string;
  entryCode: string;
  partition: AdvicePartition;
  title: string;
  body: string;
  foodCodes: string[];
  suitableDimensions: ConstitutionDimension[];
  sortOrder: number;
}

function toEntryView(row: EntryRow, foods: Map<string, FoodView>): AdviceEntryView {
  return {
    id: row.id,
    entryCode: row.entryCode,
    partition: row.partition,
    title: row.title,
    body: row.body,
    foods: row.foodCodes.map(
      (code) => foods.get(code) ?? { code, name: `未知食材(${code})`, category: null },
    ),
    suitableDimensions: [...row.suitableDimensions],
    sortOrder: row.sortOrder,
  };
}

/** 内容指纹：任一字段变化都会改变（发布冻结与"改内容必须升版本"的依据） */
export function computeAdviceChecksum(
  entries: {
    entryCode: string;
    partition: string;
    title: string;
    body: string;
    foodCodes: string[];
    suitableDimensions: string[];
    sortOrder: number;
  }[],
): string {
  const canonical = [...entries]
    .sort((a, b) => (a.entryCode < b.entryCode ? -1 : a.entryCode > b.entryCode ? 1 : 0))
    .map((entry) => ({
      entryCode: entry.entryCode,
      partition: entry.partition,
      title: entry.title,
      body: entry.body,
      foodCodes: [...entry.foodCodes].sort(),
      suitableDimensions: [...entry.suitableDimensions].sort(),
      sortOrder: entry.sortOrder,
    }));
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

/**
 * 建议条目库（T2.5，需求 §4.1.10 / §4.3）。
 *
 * 核心约束：
 * - 四分区固定；食材只能引用白名单 `food_items.code`（写入目录外食材 → 400，验收项）；
 * - 非饮食分区不得带食材；标题/正文禁 URL、禁剂量与疗程表述；
 * - 版本发布即冻结：已发布版本的条目不可增改（409，需新建版本）。
 */
@Injectable()
export class AdviceService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- 读取 ----------

  async listFoods(): Promise<FoodView[]> {
    const rows = await this.prisma.foodItem.findMany({ orderBy: { name: 'asc' } });
    return rows.map((row) => ({ code: row.code, name: row.name, category: row.category }));
  }

  private async foodMap(codes: string[]): Promise<Map<string, FoodView>> {
    if (codes.length === 0) {
      return new Map();
    }
    const rows = await this.prisma.foodItem.findMany({ where: { code: { in: codes } } });
    return new Map(
      rows.map((row) => [row.code, { code: row.code, name: row.name, category: row.category }]),
    );
  }

  /** 当前发布版本，按四分区固定顺序返回（空分区也返回 entries: []） */
  async current(dimension?: ConstitutionDimension): Promise<AdviceLibraryView> {
    const version = await this.prisma.adviceVersion.findFirst({
      where: { code: ADVICE_LIBRARY_CODE, status: 'published' },
      orderBy: { publishedAt: 'desc' },
      include: { entries: { orderBy: [{ sortOrder: 'asc' }, { entryCode: 'asc' }] } },
    });
    if (!version) {
      throw new NotFoundException('尚未发布建议条目库');
    }

    const entries = dimension
      ? version.entries.filter(
          (entry) =>
            entry.suitableDimensions.length === 0 || entry.suitableDimensions.includes(dimension),
        )
      : version.entries;
    const foods = await this.foodMap([...new Set(entries.flatMap((entry) => entry.foodCodes))]);

    return {
      version: version.version,
      partitions: ADVICE_PARTITIONS.map((partition) => ({
        partition,
        label: ADVICE_PARTITION_LABELS[partition],
        entries: entries
          .filter((entry) => entry.partition === partition)
          .map((entry) => toEntryView(entry, foods)),
      })),
    };
  }

  async listVersions(): Promise<AdviceVersionView[]> {
    const rows = await this.prisma.adviceVersion.findMany({
      where: { code: ADVICE_LIBRARY_CODE },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { entries: true } } },
    });
    return rows.map((row) => ({
      version: row.version,
      status: row.status,
      note: row.note,
      entryCount: row._count.entries,
      publishedAt: row.publishedAt,
    }));
  }

  async getVersion(
    version: string,
  ): Promise<{ version: string; status: string; entries: AdviceEntryView[] }> {
    const row = await this.prisma.adviceVersion.findUnique({
      where: { code_version: { code: ADVICE_LIBRARY_CODE, version } },
      include: { entries: { orderBy: [{ sortOrder: 'asc' }, { entryCode: 'asc' }] } },
    });
    if (!row) {
      throw new NotFoundException('建议库版本不存在');
    }
    const foods = await this.foodMap([...new Set(row.entries.flatMap((entry) => entry.foodCodes))]);
    return {
      version: row.version,
      status: row.status,
      entries: row.entries.map((entry) => toEntryView(entry, foods)),
    };
  }

  // ---------- 写入（draft 版本） ----------

  private async draftVersion(version?: string) {
    const row = version
      ? await this.prisma.adviceVersion.findUnique({
          where: { code_version: { code: ADVICE_LIBRARY_CODE, version } },
        })
      : await this.prisma.adviceVersion.findFirst({
          where: { code: ADVICE_LIBRARY_CODE, status: 'draft' },
          orderBy: { createdAt: 'desc' },
        });
    if (!row) {
      throw new NotFoundException('没有可编辑的 draft 版本，请先创建新版本');
    }
    if (row.status === 'published') {
      throw new ConflictException('该版本已发布并冻结，请新建版本后再修改');
    }
    return row;
  }

  async createVersion(version: string, note?: string): Promise<AdviceVersionView> {
    const existing = await this.prisma.adviceVersion.findUnique({
      where: { code_version: { code: ADVICE_LIBRARY_CODE, version } },
    });
    if (existing) {
      throw new ConflictException('版本号已存在');
    }
    const created = await this.prisma.adviceVersion.create({
      data: {
        code: ADVICE_LIBRARY_CODE,
        version,
        status: 'draft',
        checksum: computeAdviceChecksum([]),
        note: note ?? null,
      },
    });
    return {
      version: created.version,
      status: created.status,
      note: created.note,
      entryCount: 0,
      publishedAt: created.publishedAt,
    };
  }

  private async assertEntryRules(
    versionId: string,
    input: Pick<
      AdviceEntryInput,
      'entryCode' | 'partition' | 'title' | 'body' | 'foodCodes' | 'suitableDimensions'
    >,
    excludeId?: string,
  ): Promise<string[]> {
    if (!ADVICE_PARTITIONS.includes(input.partition)) {
      throw new BadRequestException('分区只能是 diet / routine / exercise / emotion');
    }
    const title = input.title.trim();
    const body = input.body.trim();
    if (!title || title.length > ADVICE_LIMITS.titleMax) {
      throw new BadRequestException(`标题必填且不超过 ${ADVICE_LIMITS.titleMax} 字`);
    }
    if (!body || body.length > ADVICE_LIMITS.bodyMax) {
      throw new BadRequestException(`正文必填且不超过 ${ADVICE_LIMITS.bodyMax} 字`);
    }
    if (URL_PATTERN.test(`${title}${body}`)) {
      throw new BadRequestException('建议文案不得包含链接（§4.1.10 无链接）');
    }
    if (DOSAGE_PATTERN.test(body) || TREATMENT_PATTERN.test(body)) {
      throw new BadRequestException('建议文案不得包含剂量或疗程表述（§4.1.10 无剂量）');
    }

    const dimensions = input.suitableDimensions ?? [];
    const invalidDimension = dimensions.find(
      (dimension) => !CONSTITUTION_DIMENSIONS.includes(dimension),
    );
    if (invalidDimension) {
      throw new BadRequestException(`体质维度不在枚举内：${invalidDimension}`);
    }

    const foodCodes = input.foodCodes ?? [];
    if (input.partition === 'diet') {
      if (foodCodes.length === 0) {
        throw new BadRequestException('饮食建议至少选择一个白名单食材');
      }
      const known = await this.prisma.foodItem.findMany({
        where: { code: { in: foodCodes } },
        select: { code: true },
      });
      const knownCodes = new Set(known.map((item) => item.code));
      const unknown = foodCodes.filter((code) => !knownCodes.has(code));
      if (unknown.length > 0) {
        throw new BadRequestException(
          `食材不在《既是食品又是中药材的物质目录》白名单内：${unknown.join(',')}`,
        );
      }
    } else if (foodCodes.length > 0) {
      throw new BadRequestException('非饮食分区不得携带食材');
    }

    const duplicate = await this.prisma.adviceEntry.findFirst({
      where: {
        versionId,
        entryCode: input.entryCode,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException('同版本内 entryCode 必须唯一');
    }

    const count = await this.prisma.adviceEntry.count({
      where: {
        versionId,
        partition: input.partition,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
    if (count >= ADVICE_LIMITS.maxEntriesPerPartition) {
      throw new BadRequestException(`每个分区最多 ${ADVICE_LIMITS.maxEntriesPerPartition} 条建议`);
    }

    return foodCodes;
  }

  async createEntry(input: AdviceEntryInput): Promise<AdviceEntryView> {
    const version = await this.draftVersion(input.version);
    const foodCodes = await this.assertEntryRules(version.id, input);
    const created = await this.prisma.adviceEntry.create({
      data: {
        versionId: version.id,
        entryCode: input.entryCode,
        partition: input.partition,
        title: input.title.trim(),
        body: input.body.trim(),
        foodCodes,
        suitableDimensions: input.suitableDimensions ?? [],
        sortOrder: input.sortOrder ?? 0,
      },
    });
    const foods = await this.foodMap(created.foodCodes);
    return toEntryView(created, foods);
  }

  async updateEntry(
    id: string,
    input: Omit<AdviceEntryInput, 'version'>,
  ): Promise<{ before: AdviceEntryView; after: AdviceEntryView }> {
    const existing = await this.prisma.adviceEntry.findUnique({
      where: { id },
      include: { version: true },
    });
    if (!existing) {
      throw new NotFoundException('建议条目不存在');
    }
    if (existing.version.status === 'published') {
      throw new ConflictException('该版本已发布并冻结，请新建版本后再修改');
    }
    const foodCodes = await this.assertEntryRules(existing.versionId, input, id);
    const updated = await this.prisma.adviceEntry.update({
      where: { id },
      data: {
        entryCode: input.entryCode,
        partition: input.partition,
        title: input.title.trim(),
        body: input.body.trim(),
        foodCodes,
        suitableDimensions: input.suitableDimensions ?? [],
        sortOrder: input.sortOrder ?? existing.sortOrder,
      },
    });
    const foods = await this.foodMap([...new Set([...existing.foodCodes, ...updated.foodCodes])]);
    return { before: toEntryView(existing, foods), after: toEntryView(updated, foods) };
  }

  /** 发布：计算指纹并冻结；同版本内容变了但没升版本 → 由调用方保证版本号递增 */
  async publish(version: string): Promise<AdviceVersionView> {
    const row = await this.prisma.adviceVersion.findUnique({
      where: { code_version: { code: ADVICE_LIBRARY_CODE, version } },
      include: { entries: true },
    });
    if (!row) {
      throw new NotFoundException('建议库版本不存在');
    }
    if (row.status === 'published') {
      throw new ConflictException('该版本已发布');
    }
    if (row.entries.length === 0) {
      throw new BadRequestException('空版本不能发布');
    }
    const checksum = computeAdviceChecksum(row.entries);
    const published = await this.prisma.adviceVersion.update({
      where: { id: row.id },
      data: { status: 'published', checksum, publishedAt: new Date() },
    });
    return {
      version: published.version,
      status: published.status,
      note: published.note,
      entryCount: row.entries.length,
      publishedAt: published.publishedAt,
    };
  }
}
