import { createHash } from 'node:crypto';

import type { ConstitutionDimension } from '@prisma/client';
import { CONSTITUTION_DIMENSIONS as SHARED_CONSTITUTION_DIMENSIONS } from '@tizhi/shared';

/** 量表标识（一期固定） */
export const SCALE_CODE = 'tcm_standard';

/** 占位题库版本号：真题到位后按「升版本 + placeholder=false」替换 */
export const PLACEHOLDER_VERSION = '0.1.0';

/** 五级选项文案（需求 §4.1.1：没有／很少／有时／经常／总是，计 1–5 分） */
export const OPTION_LABELS = ['没有', '很少', '有时', '经常', '总是'] as const;

export interface ScaleOptionInput {
  value: number;
  label: string;
}

export interface ScaleQuestionInput {
  seq: number;
  dimension: ConstitutionDimension;
  reverse: boolean;
  stem: string;
  options: ScaleOptionInput[];
}

export interface ScaleChecksumInput {
  code: string;
  questions: ScaleQuestionInput[];
}

/**
 * 九种体质：与 @tizhi/shared 的计分维度共用同一份定义（T2.2 起单一来源，避免两处漂移）。
 * Prisma 枚举 ConstitutionDimension 的取值与之逐值一致。
 */
export const CONSTITUTION_DIMENSIONS: readonly ConstitutionDimension[] =
  SHARED_CONSTITUTION_DIMENSIONS;

/**
 * 量表内容指纹（sha256）：题干/选项/维度/反向/顺序任一变化都会改变指纹。
 * 用途（T2.1 验收「版本号随配置变更递增」）：发布前比对同版本指纹，不一致即要求先递增 version。
 */
export function computeScaleChecksum(input: ScaleChecksumInput): string {
  const canonical = {
    code: input.code,
    questions: [...input.questions]
      .sort((a, b) => a.seq - b.seq)
      .map((question) => ({
        seq: question.seq,
        dimension: question.dimension,
        reverse: question.reverse,
        stem: question.stem,
        options: [...question.options]
          .sort((a, b) => a.value - b.value)
          .map((option) => ({ value: option.value, label: option.label })),
      })),
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

/**
 * 占位题库（T2.1）：27 题 = 9 体质 × 3 题，每维第 1 题反向计分。
 *
 * ⚠️ 这些不是真实量表内容：题干只是占位文案，仅用于把「配置 → 答题 → 计分 → 报告」
 * 链路打通。GB/T 46939—2025 正文到位后，用同样结构替换本函数返回的题干与维度归属，
 * 版本号递增（0.1.0 → 1.0.0）并把 placeholder 置 false 即可，服务与接口无需改动。
 */
export function placeholderQuestions(): ScaleQuestionInput[] {
  return Array.from({ length: 27 }, (_, index) => {
    const dimension = CONSTITUTION_DIMENSIONS[index % CONSTITUTION_DIMENSIONS.length];
    const withinDimension = Math.floor(index / CONSTITUTION_DIMENSIONS.length);
    return {
      seq: index + 1,
      dimension,
      reverse: withinDimension === 0,
      stem: `【占位】第 ${index + 1} 题：请按最近一周的实际感受选择（真题待 GB/T 46939—2025 正文替换）`,
      options: OPTION_LABELS.map((label, offset) => ({ value: offset + 1, label })),
    };
  });
}
