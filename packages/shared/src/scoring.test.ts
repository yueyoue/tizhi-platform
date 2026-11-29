import { describe, expect, it } from 'vitest';

import {
  CONSTITUTION_DIMENSIONS,
  convertRawScore,
  DEFAULT_SCORING_CONFIG,
  effectiveScore,
  scoreScale,
  type AnswerSheet,
  type ConstitutionDimension,
  type DimensionScore,
  type ScaleQuestionMeta,
  type ScoringResult,
} from './index';

const PER_DIMENSION = 5;

/** 合成量表：9 维度 × 5 题，每维第 1 题反向（阈值步长 5 分，便于命中 40/60 等边界） */
function buildScale(): ScaleQuestionMeta[] {
  const questions: ScaleQuestionMeta[] = [];
  let seq = 1;
  for (const dimension of CONSTITUTION_DIMENSIONS) {
    for (let index = 0; index < PER_DIMENSION; index += 1) {
      questions.push({ seq, dimension, reverse: index === 0 });
      seq += 1;
    }
  }
  return questions;
}

/** 全部题都填同一个值 */
function uniformAnswers(value: number): AnswerSheet {
  const answers: Record<number, number> = {};
  for (let seq = 1; seq <= CONSTITUTION_DIMENSIONS.length * PER_DIMENSION; seq += 1) {
    answers[seq] = value;
  }
  return answers;
}

/** 按维度覆盖选项值（顺序与题序一致，反向由计分函数处理） */
function withDimension(
  base: AnswerSheet,
  scale: ScaleQuestionMeta[],
  dimension: ConstitutionDimension,
  values: number[],
): AnswerSheet {
  const answers: Record<number, number> = { ...base };
  const own = scale.filter((question) => question.dimension === dimension);
  own.forEach((question, index) => {
    answers[question.seq] = values[index];
  });
  return answers;
}

function dimensionOf(result: ScoringResult, dimension: ConstitutionDimension): DimensionScore {
  const found = result.dimensions.find((item) => item.dimension === dimension);
  if (!found) {
    throw new Error(`维度缺失：${dimension}`);
  }
  return found;
}

describe('计分与判定（T2.2 验收）', () => {
  const scale = buildScale();

  it('反向计分：6 − 值，正向不变', () => {
    expect(effectiveScore(1, true)).toBe(5);
    expect(effectiveScore(5, true)).toBe(1);
    expect(effectiveScore(3, true)).toBe(3);
    expect(effectiveScore(4, false)).toBe(4);
  });

  it('转化分：((原始分 − 条目数) / (条目数 × 4)) × 100，保留 2 位小数', () => {
    expect(convertRawScore(5, 5)).toBe(0);
    expect(convertRawScore(15, 5)).toBe(50);
    expect(convertRawScore(25, 5)).toBe(100);
    expect(convertRawScore(7, 3)).toBe(33.33);
    expect(convertRawScore(0, 0)).toBe(0);
  });

  it('全 1：各维度 20 分，未达阈值 → 无主体质、无兼夹', () => {
    const result = scoreScale(scale, uniformAnswers(1));
    expect(result.complete).toBe(true);
    expect(result.dimensions.map((item) => item.convertedScore)).toEqual(
      Array.from({ length: 9 }, () => 20),
    );
    expect(result.balanced.level).toBe('no');
    expect(result.primary).toBeNull();
    expect(result.concurrent).toHaveLength(0);
    expect(result.conclusion).toBe('未达判定阈值');
  });

  it('全 5：各维度 80 分，偏颇体质全“是”→ 优先级最高的维度作主体质，其余为兼夹', () => {
    const result = scoreScale(scale, uniformAnswers(5));
    expect(result.dimensions.every((item) => item.convertedScore === 80)).toBe(true);
    // 全部 80 时平和质无法判“是”（其他体质未低于 30）
    expect(result.balanced.level).toBe('no');
    expect(result.primary?.dimension).toBe('qixu');
    expect(result.primary?.convertedScore).toBe(80);
    expect(result.concurrent).toHaveLength(7);
    expect(result.conclusion).toContain('主体质：气虚质');
    expect(result.conclusion).toContain('兼夹倾向：');
  });

  it('阈值上下：40 分判“是”，35 分判“倾向是”，25 分判“否”', () => {
    let answers = uniformAnswers(1);
    // 气虚质：反向题 4 → 2，其余 3/3/3/2 → 原始分 13 → 转化分 40
    answers = withDimension(answers, scale, 'qixu', [4, 3, 3, 3, 2]);
    // 痰湿质：原始分 12 → 转化分 35（倾向是）
    answers = withDimension(answers, scale, 'tanshi', [3, 2, 2, 2, 3]);

    const result = scoreScale(scale, answers);
    expect(dimensionOf(result, 'qixu').convertedScore).toBe(40);
    expect(dimensionOf(result, 'tanshi').convertedScore).toBe(35);

    expect(result.primary?.dimension).toBe('qixu');
    expect(result.primary?.level).toBe('yes');
    expect(result.concurrent).toHaveLength(1);
    expect(result.concurrent[0].dimension).toBe('tanshi');
    expect(result.concurrent[0].level).toBe('tendency');
    expect(result.conclusion).toBe('主体质：气虚质；兼夹倾向：痰湿质（倾向）');

    // 阈值下方：25 分落入“否”，不进入兼夹
    const below = withDimension(uniformAnswers(1), scale, 'shire', [1, 2, 2, 2, 2]);
    const belowResult = scoreScale(scale, below);
    expect(dimensionOf(belowResult, 'shire').convertedScore).toBe(25);
    expect(belowResult.concurrent).toHaveLength(0);
  });

  it('并列：同分时按维度声明顺序取主体质，输入顺序不影响结果', () => {
    let answers = uniformAnswers(1);
    answers = withDimension(answers, scale, 'qixu', [5, 5, 5, 5, 5]);
    answers = withDimension(answers, scale, 'tanshi', [5, 5, 5, 5, 5]);

    const straight = scoreScale(scale, answers);
    expect(straight.primary?.dimension).toBe('qixu');
    expect(straight.concurrent[0].dimension).toBe('tanshi');

    const shuffled = scoreScale([...scale].reverse(), answers);
    expect(shuffled.primary).toEqual(straight.primary);
    expect(shuffled.concurrent).toEqual(straight.concurrent);
    expect(shuffled.conclusion).toBe(straight.conclusion);
  });

  it('平和质：其余体质均低于 30 且自身 ≥60 → 主体质为平和质、无兼夹', () => {
    const answers = withDimension(uniformAnswers(1), scale, 'pinghe', [5, 5, 5, 5, 5]);
    const result = scoreScale(scale, answers);
    expect(result.balanced.level).toBe('yes');
    expect(result.primary?.dimension).toBe('pinghe');
    expect(result.primary?.fromBalanced).toBe(true);
    expect(result.concurrent).toHaveLength(0);
    expect(result.conclusion).toBe('主体质：平和质');
  });

  it('平和质“基本是”：自身 ≥60、其他均 <40，且无偏颇“是”→ 主体质平和质 + 倾向兼夹', () => {
    let answers = withDimension(uniformAnswers(1), scale, 'pinghe', [5, 5, 5, 5, 5]);
    answers = withDimension(answers, scale, 'qiyu', [2, 2, 2, 2, 2]);
    const result = scoreScale(scale, answers);
    expect(result.balanced.level).toBe('basically');
    expect(result.primary?.dimension).toBe('pinghe');
    expect(result.primary?.level).toBe('basically');
    expect(result.concurrent[0].dimension).toBe('qiyu');
    expect(result.conclusion).toContain('（基本是）');
  });

  it('缺项：返回未完成与缺失题序，不做任何判定', () => {
    const answers: Record<number, number | undefined> = { ...uniformAnswers(5) };
    delete answers[7];
    const result = scoreScale(scale, answers);

    expect(result.complete).toBe(false);
    expect(result.missingSeqs).toEqual([7]);
    expect(result.primary).toBeNull();
    expect(result.concurrent).toHaveLength(0);
    expect(result.conclusion).toBe('作答未完成，不生成判定');
  });

  it('A1 可复现：同一份作答重复运行 10 次结果完全一致', () => {
    let answers = uniformAnswers(1);
    answers = withDimension(answers, scale, 'qixu', [4, 3, 3, 3, 2]);
    answers = withDimension(answers, scale, 'tanshi', [3, 2, 2, 2, 3]);

    const baseline = JSON.stringify(scoreScale(scale, answers));
    for (let round = 0; round < 10; round += 1) {
      expect(JSON.stringify(scoreScale(scale, answers))).toBe(baseline);
    }
  });

  it('阈值参数可覆盖（真题核对后无需改算法）', () => {
    const strict = { ...DEFAULT_SCORING_CONFIG, biasedYesMin: 90, biasedTendencyMin: 80 };
    const result = scoreScale(scale, uniformAnswers(5), strict);
    expect(result.primary).toBeNull();
    expect(result.concurrent).toHaveLength(0);
  });
});
