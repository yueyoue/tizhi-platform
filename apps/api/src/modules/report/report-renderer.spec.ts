import type { ScoringResult } from '@tizhi/shared';

import {
  AI_DISCLOSURE_TEXT,
  AI_IDENTITY_TEXT,
  assertReportInvariants,
  conclusionHeadline,
  renderReport,
  renderShareCard,
} from './report-renderer';

/**
 * T5.2 纯函数单测：AI 标识在报告页与分享卡两处渲染器里恒在，
 * 且 assertReportInvariants 会拒绝任何缺标识的产物（导出长图复用报告页 HTML，故同样受保护）。
 */
const conclusion = {
  complete: true,
  missingSeqs: [],
  dimensions: [],
  balanced: { dimension: 'balanced', label: '平和质', convertedScore: 50, level: 'tendency' },
  primary: { dimension: 'qi-deficiency', label: '气虚质', basic: false, convertedScore: 55 },
  concurrent: [],
  conclusion: '主体质：气虚质',
} as unknown as ScoringResult;

const versions = { scale: '0.1.0', mapping: '0.1.0-abc', advice: '0.1.0', template: '1' };

describe('AI 标识注入（T5.2 / A2）', () => {
  const generatedAt = new Date('2026-12-09T02:00:00.000Z');

  it('报告页：页头徽标与页脚说明都用同一份标识文案', () => {
    const html = renderReport({
      layout: {},
      versions,
      generatedAt,
      conclusion,
      labels: [],
      advice: [],
    });
    expect(html).toContain(`class="badge ai-identity">${AI_IDENTITY_TEXT}`);
    expect(html).toContain(AI_DISCLOSURE_TEXT);
    expect(() => assertReportInvariants(html)).not.toThrow();
  });

  it('报告页：模板版式开关无法关闭标识', () => {
    const html = renderReport({
      layout: { theme: 'warm', showBasicInfo: false, showHistoryEntry: false },
      versions,
      generatedAt,
      conclusion,
      labels: [],
      advice: [],
    });
    expect(html).toContain(AI_IDENTITY_TEXT);
    expect(html).toContain(AI_DISCLOSURE_TEXT);
  });

  it('分享卡：带徽标、说明、结论与非诊断声明，且确定性渲染', () => {
    const input = { headline: conclusionHeadline(conclusion), generatedAt, versions };
    const a = renderShareCard(input);
    const b = renderShareCard(input);
    expect(a).toBe(b);
    expect(a).toContain(`class="badge ai-identity">${AI_IDENTITY_TEXT}`);
    expect(a).toContain(AI_DISCLOSURE_TEXT);
    expect(a).toContain('不构成医学诊断');
    expect(a).toContain('体质倾向：');
    expect(() => assertReportInvariants(a)).not.toThrow();
  });

  it('不变量校验：缺少任一标识即抛错', () => {
    const full = renderShareCard({ headline: '体质倾向：以气虚质为主', generatedAt, versions });
    // 徽标文案在页脚「AI 评测说明」中也出现，须全部移除才能触发徽标缺失校验
    expect(() => assertReportInvariants(full.split(AI_IDENTITY_TEXT).join(''))).toThrow(
      /AI 标识徽标/,
    );
    expect(() => assertReportInvariants(full.replace(AI_DISCLOSURE_TEXT, ''))).toThrow(
      /AI 标识说明/,
    );
  });
});
