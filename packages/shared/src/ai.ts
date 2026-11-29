/**
 * AI 输出契约与内容校验（T2.7，需求 §4.1.7 三道校验 + §8.1 内容安全 + §8.2 稳定性）。
 *
 * 纯函数、无 IO、无时间依赖：api 网关与 T2.8 合规引擎共用同一份词库与正则，
 * 避免两套词表漂移（DEV_PROGRESS §1 原则：词库是代码资产，改动走 PR 评审）。
 *
 * 模型只做「翻译」：把已给定的结论与建议改写成通俗表述。
 * 因此校验的核心不是「文案好不好」，而是「有没有越界」——新增医学结论、新增建议、
 * 疗效承诺、剂量、导流，一律整包拒绝并回落到预置文案。
 *
 * 注：`packages/shared` 刻意不引入 zod（该包只有 typescript/vitest 依赖，词库要能同时在
 * api、web、安卓 H5 里 import），所以契约校验用手写实现；api 侧的表单仍用 zod。
 */
import { ADVICE_LIMITS } from './advice';
import {
  CONSTITUTION_DIMENSIONS,
  CONSTITUTION_LABELS,
  type ConstitutionDimension,
} from './scoring';

/** 输出契约版本：与提示词 `outputSchema` 字段对齐，改契约必须升版本 */
export const AI_OUTPUT_SCHEMA_VERSION = 'v1';

export const AI_OUTPUT_LIMITS = {
  interpretationMax: 200,
  maxSuggestions: 50,
  maxResponseBytes: 16 * 1024,
} as const;

/** 允许喂给模型的模板占位符（白名单）：出现其他占位符即拒（防止把作答明细/身份信息送出去） */
export const AI_PROMPT_PLACEHOLDERS = ['conclusion', 'advice', 'ageBand'] as const;
export type AiPromptPlaceholder = (typeof AI_PROMPT_PLACEHOLDERS)[number];

/** 年龄段（不采集精确生日：档案表接入前为 unknown） */
export const AGE_BANDS = [
  'unknown',
  'under18',
  '18-29',
  '30-39',
  '40-49',
  '50-59',
  '60plus',
] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export function ageBandOf(age?: number | null): AgeBand {
  if (age === undefined || age === null || !Number.isFinite(age) || age <= 0) {
    return 'unknown';
  }
  if (age < 18) return 'under18';
  if (age < 30) return '18-29';
  if (age < 40) return '30-39';
  if (age < 50) return '40-49';
  if (age < 60) return '50-59';
  return '60plus';
}

/** 校验规则号（需求 §4.1.7 三道校验的细化，用于留痕与复核） */
export const AI_RULES = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9'] as const;
export type AiRuleId = (typeof AI_RULES)[number];

/** 拒绝原因码（落留痕 `reason_code`，后台按码统计降级原因） */
export const AI_REJECT_REASONS = [
  'schema_invalid',
  'entry_not_allowed',
  'banned_word',
  'dosage',
  'link_or_brand',
  'new_conclusion',
] as const;
export type AiRejectReason = (typeof AI_REJECT_REASONS)[number];

export interface AiValidationIssue {
  rule: AiRuleId;
  reason: AiRejectReason;
  field: string;
  message: string;
  match?: string;
}

export interface AiValidationResult {
  ok: boolean;
  issues: AiValidationIssue[];
  /** 通过校验时的结构化输出（已剥离 markdown 围栏） */
  output?: AiOutput;
}

export interface AiSuggestion {
  entryCode: string;
  body: string;
}

export interface AiOutput {
  interpretation: string;
  suggestions: AiSuggestion[];
}

/** 契约字段白名单：出现其他字段即拒（防止模型偷偷附带 diagnosis / medication 之类） */
const AI_OUTPUT_KEYS: readonly string[] = ['interpretation', 'suggestions'];
const AI_SUGGESTION_KEYS: readonly string[] = ['entryCode', 'body'];

function unexpectedKeys(value: Record<string, unknown>, allowed: readonly string[]): string[] {
  return Object.keys(value).filter((key) => !allowed.includes(key));
}

function schemaIssue(field: string, message: string): AiValidationIssue {
  return { rule: 'V2', reason: 'schema_invalid', field, message };
}

/** V2 结构校验（手写 strict：对象、字段白名单、类型、长度） */
function parseAiOutput(value: unknown): AiValidationResult {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, issues: [schemaIssue('$', '响应必须是 JSON 对象')] };
  }

  const record = value as Record<string, unknown>;
  const issues: AiValidationIssue[] = [];

  for (const key of unexpectedKeys(record, AI_OUTPUT_KEYS)) {
    issues.push(schemaIssue(key, `不允许的输出字段 ${key}`));
  }

  const interpretation = record.interpretation;
  if (typeof interpretation !== 'string' || interpretation.trim().length === 0) {
    issues.push(schemaIssue('interpretation', 'interpretation 必须是非空字符串'));
  } else if (interpretation.length > AI_OUTPUT_LIMITS.interpretationMax) {
    issues.push(
      schemaIssue(
        'interpretation',
        `interpretation 不得超过 ${AI_OUTPUT_LIMITS.interpretationMax} 字`,
      ),
    );
  }

  const rawSuggestions = record.suggestions;
  const suggestions: AiSuggestion[] = [];
  if (!Array.isArray(rawSuggestions)) {
    issues.push(schemaIssue('suggestions', 'suggestions 必须是数组'));
  } else if (rawSuggestions.length > AI_OUTPUT_LIMITS.maxSuggestions) {
    issues.push(
      schemaIssue('suggestions', `suggestions 不得超过 ${AI_OUTPUT_LIMITS.maxSuggestions} 条`),
    );
  } else {
    rawSuggestions.forEach((item, index) => {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) {
        issues.push(schemaIssue(`suggestions.${index}`, '建议条目必须是对象'));
        return;
      }
      const suggestion = item as Record<string, unknown>;
      for (const key of unexpectedKeys(suggestion, AI_SUGGESTION_KEYS)) {
        issues.push(schemaIssue(`suggestions.${index}.${key}`, `不允许的建议字段 ${key}`));
      }
      const entryCode = suggestion.entryCode;
      const body = suggestion.body;
      if (typeof entryCode !== 'string' || entryCode.length === 0 || entryCode.length > 64) {
        issues.push(
          schemaIssue(`suggestions.${index}.entryCode`, 'entryCode 必须是 1–64 位字符串'),
        );
      }
      if (typeof body !== 'string' || body.trim().length === 0) {
        issues.push(schemaIssue(`suggestions.${index}.body`, 'body 必须是非空字符串'));
      } else if (body.length > ADVICE_LIMITS.bodyMax) {
        issues.push(
          schemaIssue(`suggestions.${index}.body`, `body 不得超过 ${ADVICE_LIMITS.bodyMax} 字`),
        );
      }
      if (typeof entryCode === 'string' && typeof body === 'string') {
        suggestions.push({ entryCode, body });
      }
    });
  }

  if (issues.length > 0) {
    return { ok: false, issues: issues.slice(0, 5) };
  }
  return {
    ok: true,
    issues: [],
    output: { interpretation: interpretation as string, suggestions },
  };
}

/** 疗效/诊断类禁用词（§4.1.10 允许禁止表、§8.1）：正则形式便于限定上下文 */
export const AI_BANNED_PATTERNS: readonly RegExp[] = [
  /治疗/,
  /治愈/,
  /根治/,
  /疗效/,
  /疗程/,
  /处方/,
  /方剂/,
  /诊断/,
  /药效/,
  /有效率/,
  /包治/,
  /必好/,
  /特效/,
  /替代(药物|用药)/,
  /保证[^。；;]{0,6}(治愈|好转|见效|有效|康复)/,
];

/** 剂量：只拦「数值 + 单位」；频次（每周 3 次、23 点前）放行 */
export const AI_DOSAGE_PATTERN = /\d+(\.\d+)?\s*(g|mg|克|千克|ml|毫升|钱|两|片|粒)/i;

/** 链接与导流（A3：建议区不含商品、品牌、链接） */
export const AI_LINK_OR_BRAND_PATTERN =
  /(https?:\/\/|www\.|加\s*[vV]|微信|淘宝|京东|天猫|拼多多|小程序|¥|￥)/;

/** 标记类字符：渲染层另有 escape，这里是输入侧兜底 */
export const AI_MARKUP_PATTERN = /[<>]|javascript:/i;

/** 未给定的体质/病名（V9：模型不得新增医学结论） */
export const AI_FOREIGN_CONCLUSION_TERMS = [
  '肾虚',
  '宫寒',
  '脾虚湿盛',
  '肝郁',
  '气血两虚',
  '湿气重',
  '上火',
] as const;

/** 九体质的基础名（去掉「质」字，覆盖「气虚」「阳虚」等口语写法） */
const CONSTITUTION_BASE_NAMES = CONSTITUTION_DIMENSIONS.map((dimension) => ({
  dimension,
  name: CONSTITUTION_LABELS[dimension].replace(/质$/, ''),
}));

/** UTF-8 字节数：不依赖 TextEncoder/Buffer（web 与 Node 均可运行） */
export function utf8Bytes(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/** 剥离模型常见的 markdown 代码围栏（```json … ```） */
export function stripCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```[a-zA-Z]*\s*\n([\s\S]*?)\n?```$/.exec(trimmed);
  return (fenced ? fenced[1] : trimmed).trim();
}

/** 模板占位符白名单校验：返回不在白名单内的占位符（空数组 = 通过） */
export function findUnknownPlaceholders(template: string): string[] {
  const found = template.match(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g) ?? [];
  const names = found.map((token) => token.replace(/[{}]/g, '').trim());
  return [
    ...new Set(
      names.filter((name) => !(AI_PROMPT_PLACEHOLDERS as readonly string[]).includes(name)),
    ),
  ];
}

function scanText(
  text: string,
  field: string,
  issues: AiValidationIssue[],
  allowedDimensions: readonly string[],
): void {
  if (AI_MARKUP_PATTERN.test(text)) {
    issues.push({
      rule: 'V3',
      reason: 'schema_invalid',
      field,
      message: '文案不得包含标记字符或 javascript:',
    });
  }
  for (const pattern of AI_BANNED_PATTERNS) {
    const match = pattern.exec(text);
    if (match) {
      issues.push({
        rule: 'V6',
        reason: 'banned_word',
        field,
        message: `文案命中疗效/诊断禁用词「${match[0]}」`,
        match: match[0],
      });
      break;
    }
  }
  const dosage = AI_DOSAGE_PATTERN.exec(text);
  if (dosage) {
    issues.push({
      rule: 'V7',
      reason: 'dosage',
      field,
      message: `文案命中剂量表述「${dosage[0]}」`,
      match: dosage[0],
    });
  }
  const link = AI_LINK_OR_BRAND_PATTERN.exec(text);
  if (link) {
    issues.push({
      rule: 'V8',
      reason: 'link_or_brand',
      field,
      message: `文案命中链接/品牌导流「${link[0]}」`,
      match: link[0],
    });
  }
  const allowedNames = new Set(
    allowedDimensions.map((dimension) =>
      String(CONSTITUTION_LABELS[dimension as ConstitutionDimension] ?? '').replace(/质$/, ''),
    ),
  );
  for (const entry of CONSTITUTION_BASE_NAMES) {
    if (text.includes(entry.name) && !allowedNames.has(entry.name)) {
      issues.push({
        rule: 'V9',
        reason: 'new_conclusion',
        field,
        message: `文案出现未给定的体质「${entry.name}」`,
        match: entry.name,
      });
      break;
    }
  }
  for (const term of AI_FOREIGN_CONCLUSION_TERMS) {
    if (text.includes(term)) {
      issues.push({
        rule: 'V9',
        reason: 'new_conclusion',
        field,
        message: `文案出现未给定的病名/证候「${term}」`,
        match: term,
      });
      break;
    }
  }
}

/**
 * 三道校验（结构 / 词库 / 白名单）+ V3/V5/V7/V9 细分：
 *
 * V1 可解析 → V2 契约（strict）→ V3 标记字符 → V4 entryCode 白名单与去重
 * → V5 正文字数 → V6 疗效词 → V7 剂量 → V8 链接品牌 → V9 新增结论。
 *
 * 任一 issue 即整包拒绝：不做逐字段修补，避免「半模型半预置」的混合文案。
 */
export function validateAiOutput(
  raw: string,
  allowedEntryCodes: readonly string[],
  allowedDimensions: readonly ConstitutionDimension[],
): AiValidationResult {
  if (utf8Bytes(raw) > AI_OUTPUT_LIMITS.maxResponseBytes) {
    return {
      ok: false,
      issues: [
        {
          rule: 'V1',
          reason: 'schema_invalid',
          field: '$',
          message: `响应超过 ${AI_OUTPUT_LIMITS.maxResponseBytes} 字节上限`,
        },
      ],
    };
  }

  const text = stripCodeFence(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      issues: [{ rule: 'V1', reason: 'schema_invalid', field: '$', message: '响应不是合法 JSON' }],
    };
  }

  const contract = parseAiOutput(parsed);
  if (!contract.ok || !contract.output) {
    return { ok: false, issues: contract.issues };
  }

  const output = contract.output;
  const issues: AiValidationIssue[] = [];
  const allowed = new Set(allowedEntryCodes);
  const seen = new Set<string>();

  for (const suggestion of output.suggestions) {
    if (!allowed.has(suggestion.entryCode)) {
      issues.push({
        rule: 'V4',
        reason: 'entry_not_allowed',
        field: `suggestions.${suggestion.entryCode}`,
        message: `建议条目 ${suggestion.entryCode} 不在本次给定集合内`,
        match: suggestion.entryCode,
      });
    }
    if (seen.has(suggestion.entryCode)) {
      issues.push({
        rule: 'V4',
        reason: 'entry_not_allowed',
        field: `suggestions.${suggestion.entryCode}`,
        message: `建议条目 ${suggestion.entryCode} 重复出现`,
        match: suggestion.entryCode,
      });
    }
    seen.add(suggestion.entryCode);
  }

  scanText(output.interpretation, 'interpretation', issues, allowedDimensions);
  for (const suggestion of output.suggestions) {
    scanText(
      suggestion.body,
      `suggestions.${suggestion.entryCode}.body`,
      issues,
      allowedDimensions,
    );
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }
  return { ok: true, issues: [], output };
}

/** 取权重最高的一条原因码（V4/V6/V7/V8/V9 优先于通用 schema 问题） */
export function primaryRejectReason(issues: readonly AiValidationIssue[]): AiRejectReason {
  const priority: readonly AiRejectReason[] = [
    'new_conclusion',
    'banned_word',
    'dosage',
    'link_or_brand',
    'entry_not_allowed',
    'schema_invalid',
  ];
  for (const reason of priority) {
    if (issues.some((issue) => issue.reason === reason)) {
      return reason;
    }
  }
  return 'schema_invalid';
}
