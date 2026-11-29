import { Injectable } from '@nestjs/common';
import type { ConstitutionDimension, ScaleStatus } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { SCALE_CODE } from './scale-checksum';

export interface ScaleOptionView {
  value: number;
  label: string;
}

export interface ScaleQuestionView {
  seq: number;
  dimension: ConstitutionDimension;
  reverse: boolean;
  stem: string;
  options: ScaleOptionView[];
}

export interface ScaleVersionView {
  code: string;
  version: string;
  status: ScaleStatus;
  placeholder: boolean;
  checksum: string;
  questionCount: number;
  note: string | null;
  publishedAt: Date | null;
}

export interface ScaleVersionDetail extends ScaleVersionView {
  questions: ScaleQuestionView[];
}

interface VersionRow {
  code: string;
  version: string;
  status: ScaleStatus;
  placeholder: boolean;
  checksum: string;
  questionCount: number;
  note: string | null;
  publishedAt: Date | null;
}

interface QuestionRow {
  seq: number;
  dimension: ConstitutionDimension;
  reverse: boolean;
  stem: string;
  options: { value: number; label: string }[];
}

function toVersionView(row: VersionRow): ScaleVersionView {
  return {
    code: row.code,
    version: row.version,
    status: row.status,
    placeholder: row.placeholder,
    checksum: row.checksum,
    questionCount: row.questionCount,
    note: row.note,
    publishedAt: row.publishedAt,
  };
}

function toDetail(row: VersionRow & { questions: QuestionRow[] }): ScaleVersionDetail {
  return {
    ...toVersionView(row),
    questions: row.questions.map((question) => ({
      seq: question.seq,
      dimension: question.dimension,
      reverse: question.reverse,
      stem: question.stem,
      options: question.options.map((option) => ({ value: option.value, label: option.label })),
    })),
  };
}

/**
 * 量表配置（T2.1，需求 §4.1.1：量表、题序、计分、维度归属、反向规则全部锁定）。
 *
 * 本服务**只读**：没有任何新增/修改/删除题目的方法，后台也没有对应路由；
 * 配置变更只能通过「seed/运维导入新版本 + 版本号递增」完成（见 scale-checksum 的 checksum 校验）。
 */
@Injectable()
export class ScaleService {
  constructor(private readonly prisma: PrismaService) {}

  /** 当前生效量表：最新已发布版本（无发布版本返回 null） */
  async current(): Promise<ScaleVersionDetail | null> {
    const row = await this.prisma.scaleVersion.findFirst({
      where: { code: SCALE_CODE, status: 'published' },
      orderBy: { publishedAt: 'desc' },
      include: {
        questions: {
          orderBy: { seq: 'asc' },
          include: { options: { orderBy: { value: 'asc' } } },
        },
      },
    });
    return row ? toDetail(row) : null;
  }

  /** 全部版本（含未发布）——后台可见版本演进历史 */
  async listVersions(): Promise<ScaleVersionView[]> {
    const rows = await this.prisma.scaleVersion.findMany({
      where: { code: SCALE_CODE },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toVersionView);
  }

  /** 指定版本详情（题目按 seq 升序） */
  async getVersion(version: string): Promise<ScaleVersionDetail | null> {
    const row = await this.prisma.scaleVersion.findUnique({
      where: { code_version: { code: SCALE_CODE, version } },
      include: {
        questions: {
          orderBy: { seq: 'asc' },
          include: { options: { orderBy: { value: 'asc' } } },
        },
      },
    });
    return row ? toDetail(row) : null;
  }
}
