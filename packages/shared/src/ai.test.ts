import { describe, expect, it } from 'vitest';

import {
  ageBandOf,
  AI_OUTPUT_LIMITS,
  findUnknownPlaceholders,
  primaryRejectReason,
  stripCodeFence,
  utf8Bytes,
  validateAiOutput,
} from './ai';
import {
  FALLBACK_INTERPRETATIONS,
  FALLBACK_INTERPRETATIONS_NONE,
  fallbackInterpretation,
} from './ai-fallback';

const ALLOWED_CODES = ['diet_qixu_01', 'routine_qixu_01'];
const ALLOWED_DIMENSIONS = ['qixu'] as const;

function payload(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    interpretation: '以气虚质为主，容易疲乏，注意劳逸结合。',
    suggestions: [{ entryCode: 'diet_qixu_01', body: '可适量选择山药、莲子。' }],
    ...overrides,
  });
}

function validate(raw: string) {
  return validateAiOutput(raw, ALLOWED_CODES, ALLOWED_DIMENSIONS);
}

describe('AI 输出校验（T2.7 三道校验）', () => {
  it('合法输出通过，并返回结构化结果', () => {
    const result = validate(payload());
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.output?.suggestions[0].entryCode).toBe('diet_qixu_01');
  });

  it('剥离 markdown 代码围栏后仍可解析', () => {
    const result = validate(`\`\`\`json\n${payload()}\n\`\`\``);
    expect(result.ok).toBe(true);
    expect(stripCodeFence('普通文本')).toBe('普通文本');
  });

  it('V1：非 JSON 直接拒绝', () => {
    const result = validate('抱歉，我无法回答');
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({ rule: 'V1', reason: 'schema_invalid' });
  });

  it('V1：超过 16KB 响应拒绝', () => {
    const huge = payload({ interpretation: 'a'.repeat(AI_OUTPUT_LIMITS.maxResponseBytes) });
    const result = validate(huge);
    expect(result.ok).toBe(false);
    expect(result.issues[0].rule).toBe('V1');
  });

  it('V2：额外字段（模型偷带 diagnosis）被 strict 拒绝', () => {
    const result = validate(payload({ diagnosis: '脾虚' }));
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({ rule: 'V2', reason: 'schema_invalid' });
  });

  it('V2：解读超过 200 字被拒绝', () => {
    const result = validate(payload({ interpretation: 'a'.repeat(201) }));
    expect(result.ok).toBe(false);
    expect(result.issues[0].rule).toBe('V2');
  });

  it('V3：含标签字符被拒绝', () => {
    const result = validate(payload({ interpretation: '注意<b>休息</b>' }));
    expect(result.ok).toBe(false);
    expect(result.issues[0].rule).toBe('V3');
  });

  it('V4：引用集合外 entryCode 被拒绝', () => {
    const result = validate(
      payload({ suggestions: [{ entryCode: 'diet_not_exist_99', body: '随便写点' }] }),
    );
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({
      rule: 'V4',
      reason: 'entry_not_allowed',
      match: 'diet_not_exist_99',
    });
  });

  it('V4：重复 entryCode 被拒绝', () => {
    const result = validate(
      payload({
        suggestions: [
          { entryCode: 'diet_qixu_01', body: '第一条' },
          { entryCode: 'diet_qixu_01', body: '第二条' },
        ],
      }),
    );
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.rule === 'V4')).toBe(true);
  });

  it('V6：疗效词被拦截', () => {
    const result = validate(payload({ interpretation: '坚持一周即可根治疲劳。' }));
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({ rule: 'V6', reason: 'banned_word', match: '根治' });
  });

  it('V6：正常表述「保证睡眠充足」不误伤', () => {
    const result = validate(payload({ interpretation: '注意保证睡眠充足，作息规律。' }));
    expect(result.ok).toBe(true);
  });

  it('V7：剂量被拦截，频次放行', () => {
    const dosage = validate(
      payload({ suggestions: [{ entryCode: 'diet_qixu_01', body: '每日 15g 山药煮水。' }] }),
    );
    expect(dosage.ok).toBe(false);
    expect(dosage.issues[0]).toMatchObject({ rule: 'V7', reason: 'dosage' });

    const frequency = validate(payload({ interpretation: '每周 3 次，23 点前入睡。' }));
    expect(frequency.ok).toBe(true);
  });

  it('V8：链接与品牌导流被拦截', () => {
    const result = validate(payload({ interpretation: '详情见 https://example.com 或加V咨询' }));
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({ rule: 'V8', reason: 'link_or_brand' });
  });

  it('V9：未给定的体质/病名被拦截', () => {
    const result = validate(payload({ interpretation: '你可能还有肾虚，需要进一步检查。' }));
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({ rule: 'V9', reason: 'new_conclusion', match: '肾虚' });
  });

  it('V9：解读提及本次给定的体质可放行', () => {
    const result = validate(payload({ interpretation: '气虚质人群容易疲乏，注意休息。' }));
    expect(result.ok).toBe(true);
  });

  it('拒绝原因码按优先级取（结论越界优先于结构问题）', () => {
    expect(
      primaryRejectReason([
        { rule: 'V2', reason: 'schema_invalid', field: '$', message: 'x' },
        { rule: 'V9', reason: 'new_conclusion', field: 'interpretation', message: 'y' },
      ]),
    ).toBe('new_conclusion');
    expect(primaryRejectReason([])).toBe('schema_invalid');
  });
});

describe('AI 网关辅助函数', () => {
  it('模板占位符白名单：未知占位符被识别', () => {
    expect(findUnknownPlaceholders('结论：{{conclusion}}，建议：{{advice}}')).toEqual([]);
    expect(findUnknownPlaceholders('{{conclusion}} {{answer}} {{phone}}')).toEqual([
      'answer',
      'phone',
    ]);
  });

  it('年龄段映射', () => {
    expect(ageBandOf(undefined)).toBe('unknown');
    expect(ageBandOf(17)).toBe('under18');
    expect(ageBandOf(25)).toBe('18-29');
    expect(ageBandOf(45)).toBe('40-49');
    expect(ageBandOf(60)).toBe('60plus');
  });

  it('UTF-8 字节数（中文 3 字节）', () => {
    expect(utf8Bytes('abc')).toBe(3);
    expect(utf8Bytes('中医')).toBe(6);
  });

  it('预置文案：按主体质取，空维度或未知维度回落通用文案', () => {
    expect(fallbackInterpretation(['qixu'])).toBe(FALLBACK_INTERPRETATIONS.qixu);
    expect(fallbackInterpretation([])).toBe(FALLBACK_INTERPRETATIONS_NONE);
    expect(fallbackInterpretation(['not_a_dimension'])).toBe(FALLBACK_INTERPRETATIONS_NONE);
  });

  it('预置文案不含疗效词与剂量（自身也要过合规底线）', () => {
    for (const text of Object.values(FALLBACK_INTERPRETATIONS)) {
      const result = validateAiOutput(
        JSON.stringify({ interpretation: text, suggestions: [] }),
        [],
        [],
      );
      expect(result.issues.filter((issue) => issue.rule === 'V6' || issue.rule === 'V7')).toEqual(
        [],
      );
    }
  });
});
