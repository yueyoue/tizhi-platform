import {
  computeScaleChecksum,
  CONSTITUTION_DIMENSIONS,
  OPTION_LABELS,
  PLACEHOLDER_VERSION,
  placeholderQuestions,
  SCALE_CODE,
} from './scale-checksum';

describe('量表配置（T2.1）', () => {
  it('占位题库结构：27 题 = 9 体质 × 3，题序 1..27，五级选项', () => {
    const questions = placeholderQuestions();
    expect(questions).toHaveLength(27);
    expect(questions.map((q) => q.seq)).toEqual(Array.from({ length: 27 }, (_, i) => i + 1));

    for (const dimension of CONSTITUTION_DIMENSIONS) {
      expect(questions.filter((q) => q.dimension === dimension)).toHaveLength(3);
    }
    expect(new Set(questions.map((q) => q.dimension)).size).toBe(9);

    for (const question of questions) {
      expect(question.options.map((o) => o.value)).toEqual([1, 2, 3, 4, 5]);
      expect(question.options.map((o) => o.label)).toEqual([...OPTION_LABELS]);
    }
  });

  it('占位题库：每维第 1 题反向计分（共 9 题反向）', () => {
    const questions = placeholderQuestions();
    expect(questions.filter((q) => q.reverse)).toHaveLength(9);
    for (const dimension of CONSTITUTION_DIMENSIONS) {
      const own = questions.filter((q) => q.dimension === dimension);
      expect(own.filter((q) => q.reverse)).toHaveLength(1);
    }
  });

  it('题干明确标注占位与真题待替换，避免误当正式量表', () => {
    for (const question of placeholderQuestions()) {
      expect(question.stem).toContain('【占位】');
      expect(question.stem).toContain('GB/T 46939—2025');
    }
  });

  it('checksum：同内容稳定，且与题目数组顺序无关', () => {
    const questions = placeholderQuestions();
    const reversed = [...questions].reverse();
    expect(computeScaleChecksum({ code: SCALE_CODE, questions })).toBe(
      computeScaleChecksum({ code: SCALE_CODE, questions: reversed }),
    );
  });

  it('checksum：题干/选项文案/维度/反向/顺序任一变更都会改变指纹（触发升版本）', () => {
    const base = placeholderQuestions();
    const baseline = computeScaleChecksum({ code: SCALE_CODE, questions: base });

    const stemChanged = base.map((q) => (q.seq === 1 ? { ...q, stem: `${q.stem}-改` } : q));
    const labelChanged = base.map((q) =>
      q.seq === 1
        ? { ...q, options: q.options.map((o) => (o.value === 1 ? { ...o, label: '从不' } : o)) }
        : q,
    );
    const dimensionChanged = base.map((q) =>
      q.seq === 1 ? { ...q, dimension: CONSTITUTION_DIMENSIONS[1] } : q,
    );
    const reverseChanged = base.map((q) => (q.seq === 1 ? { ...q, reverse: !q.reverse } : q));
    const seqSwapped = base.map((q) =>
      q.seq === 1 ? { ...q, seq: 2 } : q.seq === 2 ? { ...q, seq: 1 } : q,
    );

    for (const variant of [
      stemChanged,
      labelChanged,
      dimensionChanged,
      reverseChanged,
      seqSwapped,
    ]) {
      expect(computeScaleChecksum({ code: SCALE_CODE, questions: variant })).not.toBe(baseline);
    }
  });

  it('版本号常量：占位版本 0.1.0（真题到位后升为 1.0.0）', () => {
    expect(PLACEHOLDER_VERSION).toBe('0.1.0');
    expect(SCALE_CODE).toBe('tcm_standard');
  });
});
