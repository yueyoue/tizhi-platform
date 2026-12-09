import { createHash } from 'node:crypto';
import type { ScoringResult } from '@tizhi/shared';

/** 模板可排序的内容区块（三块必须都存在：模板只能调顺序，不能删区块） */
export const REPORT_SECTIONS = ['clusters', 'conclusion', 'advice'] as const;
export type ReportSection = (typeof REPORT_SECTIONS)[number];

/**
 * AI 显式标识（T5.2，需求 §8.2 / A2）：报告页、导出长图、分享卡三处共用同一段文字。
 * 常量化 + 不变量校验，保证标识不能被模板版式或调用方参数关闭/篡改。
 */
export const AI_IDENTITY_TEXT = 'AI 评测';
export const AI_DISCLOSURE_TEXT =
  '本报告解读文案由 AI 辅助生成，体质判定由标准化量表规则计算，可复现。';

/** 模板版式参数：只改版式，不能关闭必填合规元素 */
export interface ReportLayout {
  theme?: 'light' | 'warm';
  showBasicInfo?: boolean;
  showHistoryEntry?: boolean;
  sectionOrder?: ReportSection[];
}

export interface ReportLabelGroup {
  bodyPart: string;
  bodyPartLabel: string;
  items: { labelText: string }[];
}

export interface ReportAdviceGroup {
  partition: string;
  label: string;
  entries: { entryCode: string; title: string; body: string; foods: { name: string }[] }[];
}

/** 作答回看行（T2.10，§4.1.9 ⑥）：题干与选项文案按会话锁定的量表版本取，不读「当前版本」 */
export interface ReportAnswerRow {
  seq: number;
  question: string;
  value: number;
  label: string;
}

export interface ReportRenderInput {
  layout: ReportLayout;
  versions: {
    scale: string;
    mapping: string;
    advice: string;
    template: string;
    aiModel?: string | null;
    prompt?: string | null;
  };
  generatedAt: Date;
  conclusion: ScoringResult;
  labels: ReportLabelGroup[];
  advice: ReportAdviceGroup[];
  /** 作答回看（T2.10，§4.1.9 ⑥）：常驻正文、不可折叠 */
  answers?: ReportAnswerRow[];
  basicInfo?: { age?: number; heightCm?: number; weightKg?: number };
  /**
   * AI 文案（T2.7）：解读段 + 按 entryCode 覆盖的建议正文。
   * `source` 只影响「AI 分工说明」的措辞，不影响标识是否存在（A2 要求标识恒在）。
   */
  ai?: {
    interpretation: string;
    adviceBodies: Record<string, string>;
    source: 'ai' | 'fallback';
  };
}

/** 模板版式指纹（发布时计算，防手改漂移）：只覆盖版式参数，不含合规元素 */
export function computeTemplateChecksum(layout: ReportLayout): string {
  const canonical = {
    theme: layout.theme ?? 'light',
    showBasicInfo: layout.showBasicInfo ?? true,
    showHistoryEntry: layout.showHistoryEntry ?? true,
    sectionOrder: normalizeSectionOrder(layout.sectionOrder),
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

/** 区块顺序：模板只决定「谁在前」，未列出的区块按声明序补在后面（不能被隐藏） */
export function normalizeSectionOrder(order?: readonly string[]): ReportSection[] {
  const ordered: ReportSection[] = [];
  for (const item of order ?? []) {
    if (!(REPORT_SECTIONS as readonly string[]).includes(item)) {
      continue;
    }
    const section = item as ReportSection;
    if (!ordered.includes(section)) {
      ordered.push(section);
    }
  }
  return [...ordered, ...REPORT_SECTIONS.filter((section) => !ordered.includes(section))];
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 生成时间：固定按北京时间展示（+08:00，不依赖服务器时区），保证渲染确定性 */
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;

export function formatGeneratedAt(date: Date): string {
  const beijing = new Date(date.getTime() + BEIJING_OFFSET_MS);
  return `${beijing.toISOString().slice(0, 16).replace('T', ' ').replace(/-/g, '.')}（北京时间）`;
}

function renderClusters(labels: ReportLabelGroup[]): string {
  const clusters = labels
    .filter((group) => group.items.length > 0)
    .map(
      (group) => `
        <section class="cluster" aria-label="${escapeHtml(group.bodyPartLabel)}">
          <h3>${escapeHtml(group.bodyPartLabel)}</h3>
          <ul>${group.items.map((item) => `<li>${escapeHtml(item.labelText)}</li>`).join('')}</ul>
        </section>`,
    )
    .join('');
  return `<section class="clusters">${clusters || '<p class="muted">暂无可点亮的标签</p>'}</section>`;
}

/** 兼夹文案（§4.1.8 四分法）：是 → 「痰湿质」，倾向 → 「痰湿倾向」 */
function concurrentText(conclusion: ScoringResult): string {
  return conclusion.concurrent
    .map((item) =>
      item.level === 'tendency' ? `${item.label.replace(/质$/, '')}倾向` : item.label,
    )
    .join('、');
}

/** 结论标题（§4.1.8 四分法）：体质倾向：以 X 为主（基本是），兼夹 Y 倾向 */
export function conclusionHeadline(conclusion: ScoringResult): string {
  const concurrent = concurrentText(conclusion);
  const primary = conclusion.primary;
  if (!primary) {
    return concurrent ? `体质倾向：未达主体质判定线，兼夹${concurrent}` : '体质倾向：未达判定阈值';
  }
  const head = `体质倾向：以${primary.label}为主${primary.basic ? '（基本是）' : ''}`;
  return concurrent ? `${head}，兼夹${concurrent}` : head;
}

function renderConclusion(conclusion: ScoringResult, ai?: ReportRenderInput['ai']): string {
  const interpretation = ai?.interpretation
    ? `<p class="ai-text">${escapeHtml(ai.interpretation)}</p>`
    : '';
  // 分工说明恒在（A19）：只切换措辞，不允许因降级而消失
  const aiNote =
    ai?.source === 'fallback'
      ? '体质判定由标准化量表规则计算，本次解读文案为平台预置（AI 服务不可用或未通过校验）。'
      : '体质判定由标准化量表规则计算，解读文案由 AI 辅助生成。';
  return `
    <section class="card" aria-label="体质倾向">
      <h2>${escapeHtml(conclusionHeadline(conclusion))}</h2>
      ${interpretation}
      <p>依据 GB/T 46939—2025《中医体质分类与判定》</p>
      <p>本结果为健康自评，不构成医学诊断，不作为用药或治疗依据。</p>
      <p>${aiNote}</p>
      <p>如有明显不适或症状持续，请及时就医。</p>
    </section>`;
}

/** 公共标识块（T5.2）：页头徽标 + 页脚说明，页面/长图/分享卡都从这一个函数出，避免三处漂移 */
function renderAiIdentityMarkup(): { badge: string; disclosure: string } {
  return {
    badge: `<span class="badge ai-identity">${AI_IDENTITY_TEXT}</span>`,
    disclosure: `<p class="ai-identity-disclosure">AI 评测说明：${AI_DISCLOSURE_TEXT}</p>`,
  };
}

function renderAdvice(
  groups: ReportAdviceGroup[],
  adviceBodies: Record<string, string> = {},
): string {
  return groups
    .map(
      (group) => `
        <section class="advice" aria-label="${escapeHtml(group.label)}">
          <h3>${escapeHtml(group.label)}</h3>
          ${
            group.entries.length === 0
              ? '<p class="muted">暂无适配该体质的建议</p>'
              : `<ul>
            ${group.entries
              .map(
                (entry) => `
              <li>
                <strong>${escapeHtml(entry.title)}</strong>
                <p>${escapeHtml(adviceBodies[entry.entryCode] ?? entry.body)}</p>
                ${
                  entry.foods.length > 0
                    ? `<p class="muted">可用食材：${entry.foods
                        .map((food) => escapeHtml(food.name))
                        .join('、')}</p>`
                    : ''
                }
              </li>`,
              )
              .join('')}
          </ul>`
          }
        </section>`,
    )
    .join('');
}

/** 「我的作答」（T2.10，§4.1.9 ⑥）：常驻正文、不可折叠；题序 + 题干 + 所选选项 */
function renderAnswers(answers?: ReportAnswerRow[]): string {
  if (!answers || answers.length === 0) {
    return '';
  }
  const items = answers
    .map(
      (answer) =>
        `<li><span class="seq">${answer.seq}.</span> ${escapeHtml(answer.question)}
          <span class="muted">${escapeHtml(answer.label)}（${answer.value} 分）</span></li>`,
    )
    .join('');
  return `
    <section class="answers" aria-label="我的作答">
      <h3>我的作答</h3>
      <ol class="answers-list">${items}</ol>
    </section>`;
}

/**
 * 服务端渲染报告 HTML（T2.6，需求 §4.1.9 版式 + 「四加一」必填元素）。
 *
 * 纯函数：除入参 generatedAt 外不读时间、无随机 → 同输入必同输出（A1/A6 可逐字比对）。
 * 必填合规元素（AI 标识、标准依据、非诊断声明、生成时间、AI 分工说明）硬编码在模板里，
 * 不受 `layout` 控制，模板只能改主题与区块顺序。
 */
export function renderReport(input: ReportRenderInput): string {
  const { layout } = input;
  const theme = layout.theme === 'warm' ? 'theme-warm' : 'theme-light';
  const identity = renderAiIdentityMarkup();
  const basicInfo =
    layout.showBasicInfo !== false && input.basicInfo
      ? `<section class="basic">${[
          input.basicInfo.age ? `${input.basicInfo.age} 岁` : '',
          input.basicInfo.heightCm ? `${input.basicInfo.heightCm}cm` : '',
          input.basicInfo.weightKg ? `${input.basicInfo.weightKg}kg` : '',
        ]
          .filter(Boolean)
          .map((item) => `<span>${escapeHtml(item)}</span>`)
          .join('')}</section>`
      : '';

  const blocks: Record<ReportSection, string> = {
    clusters: renderClusters(input.labels),
    conclusion: renderConclusion(input.conclusion, input.ai),
    advice: renderAdvice(input.advice, input.ai?.adviceBodies ?? {}),
  };

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>健康评测结果</title>
<style>
  :root { --fg:#1f2328; --muted:#6b7280; --line:#e5e7eb; }
  body.theme-warm { --bg:#fffaf3; } body.theme-light { --bg:#ffffff; }
  body { margin:0; background:var(--bg); color:var(--fg); font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; }
  main { max-width:720px; margin:0 auto; padding:16px; }
  .top { display:flex; justify-content:space-between; align-items:center; gap:8px; }
  .badge { border:1px solid var(--line); border-radius:999px; padding:2px 8px; font-size:12px; color:var(--muted); }
  .clusters { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:12px 0; }
  .cluster { border:1px solid var(--line); border-radius:12px; padding:8px 12px; }
  .cluster h3 { margin:0 0 4px; font-size:14px; }
  .cluster ul { margin:0; padding-left:16px; font-size:13px; color:var(--muted); }
  .basic { display:flex; gap:16px; font-size:13px; color:var(--muted); margin:8px 0; }
  .card { border:1px solid var(--line); border-radius:12px; padding:12px 16px; margin:12px 0; }
  .card h2 { margin:0 0 8px; font-size:18px; }
  .card p { margin:4px 0; font-size:13px; }
  .ai-text { background:#f6f8fa; border-radius:8px; padding:8px 10px; color:var(--fg); }
  .advice h3 { font-size:15px; margin:16px 0 8px; }
  .advice li { margin-bottom:8px; }
  .advice p { margin:2px 0; font-size:13px; }
  .answers { margin:16px 0; }
  .answers h3 { font-size:15px; margin:0 0 8px; }
  .answers-list { margin:0; padding-left:20px; font-size:13px; }
  .answers-list li { margin-bottom:4px; }
  .answers-list .seq { color:var(--muted); }
  .muted { color:var(--muted); }
  footer { margin-top:16px; border-top:1px solid var(--line); padding-top:8px; font-size:12px; color:var(--muted); }
</style>
</head>
<body class="${theme}">
<main>
  <header class="top">
    <div>
      <div class="muted">生成时间：${escapeHtml(formatGeneratedAt(input.generatedAt))}</div>
      <h1 style="font-size:20px;margin:4px 0 0">健康评测结果</h1>
    </div>
    <div>
      ${identity.badge}
      ${layout.showHistoryEntry !== false ? '<span class="badge">历史记录</span>' : ''}
    </div>
  </header>

  ${basicInfo}
  ${normalizeSectionOrder(layout.sectionOrder)
    .map((section) => blocks[section])
    .join('\n')}

  ${renderAnswers(input.answers)}

  <footer>
    ${identity.disclosure}
    <p>量表版本 ${escapeHtml(input.versions.scale)} ｜ 映射版本 ${escapeHtml(
      input.versions.mapping,
    )} ｜ 建议库版本 ${escapeHtml(input.versions.advice)} ｜ 模板版本 ${escapeHtml(
      input.versions.template,
    )}${input.versions.aiModel ? ` ｜ 模型 ${escapeHtml(input.versions.aiModel)}` : ''}${
      input.versions.prompt ? ` ｜ 提示词 ${escapeHtml(input.versions.prompt)}` : ''
    }</p>
  </footer>
</main>
</body>
</html>`;
}

/** 分享卡渲染输入（T5.2）：只取判定结论与快照元信息，不重算、不读模型实时输出 */
export interface ShareCardRenderInput {
  headline: string;
  generatedAt: Date;
  versions: {
    scale: string;
    mapping: string;
    advice: string;
    template: string;
  };
}

/**
 * 分享卡（T5.2，需求 §8.2 / A2）：导出长图与分享卡复用同一渲染器与同一份标识函数。
 * 纯函数、无脚本无外链，AI 标识与非诊断声明常驻且不受任何开关控制。
 */
export function renderShareCard(input: ShareCardRenderInput): string {
  const identity = renderAiIdentityMarkup();
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>健康评测结果 · 分享卡</title>
<style>
  :root { --fg:#1f2328; --muted:#6b7280; --line:#e5e7eb; --bg:#ffffff; --accent:#2c5f4f; }
  body { margin:0; background:var(--bg); color:var(--fg); font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; }
  main { max-width:480px; margin:0 auto; padding:20px; }
  .top { display:flex; justify-content:space-between; align-items:center; gap:8px; }
  .badge { border:1px solid var(--accent); border-radius:999px; padding:2px 10px; font-size:12px; color:var(--accent); }
  .card { border:1px solid var(--line); border-radius:16px; padding:20px; margin:16px 0; }
  h1 { font-size:20px; margin:0 0 12px; }
  p { margin:6px 0; font-size:13px; }
  .muted { color:var(--muted); }
  footer { margin-top:16px; border-top:1px solid var(--line); padding-top:8px; font-size:11px; color:var(--muted); }
</style>
</head>
<body>
<main>
  <header class="top">
    <div class="muted">生成时间：${escapeHtml(formatGeneratedAt(input.generatedAt))}</div>
    ${identity.badge}
  </header>
  <section class="card" aria-label="体质倾向">
    <h1>${escapeHtml(input.headline)}</h1>
    <p>依据 GB/T 46939—2025《中医体质分类与判定》</p>
    <p>本结果为健康自评，不构成医学诊断，不作为用药或治疗依据。</p>
  </section>
  <footer>
    ${identity.disclosure}
    <p>量表版本 ${escapeHtml(input.versions.scale)} ｜ 映射版本 ${escapeHtml(
      input.versions.mapping,
    )} ｜ 建议库版本 ${escapeHtml(input.versions.advice)} ｜ 模板版本 ${escapeHtml(
      input.versions.template,
    )}</p>
  </footer>
</main>
</body>
</html>`;
}

/**
 * 报告内容不变量：无脚本、无外链、无商品/品牌入口（§4.1.10）、无折叠层（§4.1.9），
 * 且三处载体（报告页/导出长图/分享卡）都必须带 AI 显式标识与说明（§8.2 / A2，不可关闭）。
 * 渲染后立即校验，命中即抛错——宁可渲染失败也不产出违规页面。
 */
export function assertReportInvariants(html: string): void {
  const forbidden = [
    { pattern: /<script/i, message: '报告不得包含脚本' },
    { pattern: /https?:\/\//i, message: '报告不得包含外链' },
    { pattern: /商品|购物车|淘宝|京东|天猫|拼多多/, message: '报告不得包含商品/品牌入口' },
    // §4.1.8 / §4.1.9：合规信息与作答回看不得藏在折叠层里
    { pattern: /<details/i, message: '报告不得包含折叠层' },
  ];
  for (const rule of forbidden) {
    if (rule.pattern.test(html)) {
      throw new Error(`报告内容校验失败：${rule.message}`);
    }
  }
  assertAiIdentity(html);
}

/** AI 标识恒在校验（T5.2）：标识徽标 + 说明段缺一不可，且不能出现「关闭标识」的标记 */
function assertAiIdentity(html: string): void {
  for (const [label, needle] of [
    ['AI 标识徽标', AI_IDENTITY_TEXT],
    ['AI 标识说明', AI_DISCLOSURE_TEXT],
  ] as const) {
    if (!html.includes(needle)) {
      throw new Error(`报告内容校验失败：缺少${label}（标识不可关闭/篡改）`);
    }
  }
}
