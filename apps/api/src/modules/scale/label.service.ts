import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  BODY_PART_LABELS,
  BODY_PARTS,
  MAX_LABELS_PER_BODY_PART,
  type BodyPart,
} from '@tizhi/shared';

import { PrismaService } from '../../common/prisma.service';
import { SCALE_CODE } from './scale-checksum';

export interface LabelItemView {
  seq: number;
  dimension: string;
  phraseCode: string;
  labelText: string;
}

export interface LabelGroupView {
  bodyPart: BodyPart;
  bodyPartLabel: string;
  total: number;
  truncated: boolean;
  items: LabelItemView[];
}

export interface LabelMappingView extends LabelItemView {
  bodyPart: BodyPart;
  bodyPartLabel: string;
}

export interface LabelUpdateResult {
  before: LabelMappingView | null;
  after: LabelMappingView;
}

interface MappingRow {
  questionSeq: number;
  dimension: string;
  bodyPart: BodyPart;
  phraseCode: string;
}

function toItem(row: MappingRow, phraseText: Map<string, string>): LabelItemView {
  return {
    seq: row.questionSeq,
    dimension: row.dimension,
    phraseCode: row.phraseCode,
    labelText: phraseText.get(row.phraseCode) ?? '',
  };
}

function toMapping(row: MappingRow, phraseText: Map<string, string>): LabelMappingView {
  return {
    ...toItem(row, phraseText),
    bodyPart: row.bodyPart,
    bodyPartLabel: BODY_PART_LABELS[row.bodyPart],
  };
}

/**
 * 标签映射（T2.3，需求 §4.1.5：题 → 维度 → 部位 → 标签短语）。
 *
 * 约束：
 * - 部位只能是 `BODY_PARTS` 枚举，标签短语只能引用 `label_phrases` 库内 code —— 写入非枚举值一律 400；
 * - 返回按部位分组，每部位最多 `MAX_LABELS_PER_BODY_PART` 个，超出标 `truncated`（规则 2：避免一屏十几个标签）；
 * - 映射按量表版本隔离：换版本需重新 seed（版本化配置，保证报告可回溯）。
 */
@Injectable()
export class LabelService {
  constructor(private readonly prisma: PrismaService) {}

  private async currentVersionId(): Promise<string> {
    const version = await this.prisma.scaleVersion.findFirst({
      where: { code: SCALE_CODE, status: 'published' },
      orderBy: { publishedAt: 'desc' },
      select: { id: true },
    });
    if (!version) {
      throw new NotFoundException('尚未发布量表配置');
    }
    return version.id;
  }

  private async phraseTextMap(): Promise<Map<string, string>> {
    const phrases = await this.prisma.labelPhrase.findMany();
    return new Map(phrases.map((phrase) => [phrase.code, phrase.text]));
  }

  /**
   * 指定量表版本的映射（按题序升序，未分组）。
   * 报告快照按会话锁定的版本取，不能用「当前版本」——否则历史会话会读到新映射（A6）。
   */
  async listMappingsByVersion(versionId: string): Promise<LabelMappingView[]> {
    const [rows, phraseText] = await Promise.all([
      this.prisma.questionLabelMapping.findMany({
        where: { versionId },
        orderBy: { questionSeq: 'asc' },
      }),
      this.phraseTextMap(),
    ]);
    return rows.map((row) => toMapping(row, phraseText));
  }

  /** 当前版本的映射（按题序升序，未分组） */
  async listMappings(): Promise<LabelMappingView[]> {
    return this.listMappingsByVersion(await this.currentVersionId());
  }

  /** 按部位分组（部位顺序固定为 BODY_PARTS 声明序，组内按题序，最多 3 个） */
  async listGroupedForVersion(versionId: string): Promise<LabelGroupView[]> {
    const mappings = await this.listMappingsByVersion(versionId);
    return BODY_PARTS.map((bodyPart) => {
      const items = mappings.filter((item) => item.bodyPart === bodyPart);
      return {
        bodyPart,
        bodyPartLabel: BODY_PART_LABELS[bodyPart],
        total: items.length,
        truncated: items.length > MAX_LABELS_PER_BODY_PART,
        items: items.slice(0, MAX_LABELS_PER_BODY_PART).map((item) => ({
          seq: item.seq,
          dimension: item.dimension,
          phraseCode: item.phraseCode,
          labelText: item.labelText,
        })),
      };
    }).filter((group) => group.total > 0);
  }

  async listGrouped(): Promise<LabelGroupView[]> {
    return this.listGroupedForVersion(await this.currentVersionId());
  }

  /**
   * 标签短语库（后台映射配置的下拉选项，T2.12）。
   *
   * 只读；写入仍由 `updateQuestionLabel` 校验「短语必须在库内」——下拉只是交互约束，
   * 真正的红线在服务端。
   */
  async listPhrases(): Promise<{ code: string; text: string }[]> {
    const rows = await this.prisma.labelPhrase.findMany({ orderBy: { code: 'asc' } });
    return rows.map((row) => ({ code: row.code, text: row.text }));
  }

  /** 更新单题映射：部位必须在枚举内、短语必须在库内（否则 400）；题序必须存在（否则 404） */
  async updateQuestionLabel(
    seq: number,
    bodyPart: BodyPart,
    phraseCode: string,
  ): Promise<LabelUpdateResult> {
    const versionId = await this.currentVersionId();
    const question = await this.prisma.scaleQuestion.findUnique({
      where: { versionId_seq: { versionId, seq } },
      select: { seq: true, dimension: true },
    });
    if (!question) {
      throw new NotFoundException(`量表版本中不存在题序 ${seq}`);
    }

    const phrase = await this.prisma.labelPhrase.findUnique({ where: { code: phraseCode } });
    if (!phrase) {
      throw new BadRequestException('标签短语不在库内：只能从题库短语下拉选择，禁止自由输入');
    }

    const before = await this.prisma.questionLabelMapping.findUnique({
      where: { versionId_questionSeq: { versionId, questionSeq: seq } },
    });
    const after = await this.prisma.questionLabelMapping.upsert({
      where: { versionId_questionSeq: { versionId, questionSeq: seq } },
      update: { bodyPart, phraseCode, dimension: question.dimension },
      create: {
        versionId,
        questionSeq: seq,
        dimension: question.dimension,
        bodyPart,
        phraseCode,
      },
    });

    const phraseText = await this.phraseTextMap();
    return {
      before: before ? toMapping(before, phraseText) : null,
      after: toMapping(after, phraseText),
    };
  }
}
