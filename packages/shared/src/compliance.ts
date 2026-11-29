/**
 * 内容合规规则引擎（T2.8，需求 §4.3.2 商品六位置 / §4.3.5 评价与回复 / §4.4 内容预检 / §5.1 合规管理）。
 *
 * 与 T2.7 的 AI 输出校验**共用同一份词库**（`./ai`），不写第二套词表：
 * - 疗效/治疗承诺、诊断类术语复用 `AI_BANNED_PATTERNS` 与 `AI_FOREIGN_CONCLUSION_TERMS`；
 * - 链接/导流/品牌复用 `AI_LINK_OR_BRAND_PATTERN`；
 * - HTML/脚本标记复用 `AI_MARKUP_PATTERN`。
 *
 * 本文件补的是「商品与内容场景」特有的词群（绝对化用语、药品对比、脏腑功效、疾病名）与
 * 「规则 → 场景」的适用矩阵：剂量只在医学语义文本（建议/报告/AI）里拦，商品规格里的
 * 「净含量 300g」「每袋 5g」是 §4.3.2 允许的成分与规格信息，必须放行。
 *
 * 纯函数、无 IO：词库是代码资产（DEV_PROGRESS §1），改动走 PR 评审，并递增
 * `COMPLIANCE_RULESET_VERSION`。
 */
import {
  AI_BANNED_PATTERNS,
  AI_FOREIGN_CONCLUSION_TERMS,
  AI_LINK_OR_BRAND_PATTERN,
  AI_MARKUP_PATTERN,
} from './ai';
import { CONSTITUTION_DIMENSIONS, CONSTITUTION_LABELS } from './scoring';

/** 规则集版本：词库或规则矩阵任何改动都必须递增（与 PR 评审同步；命中记录按版本可回溯） */
export const COMPLIANCE_RULESET_VERSION = '2026.11.1';

/**
 * 合规场景：需求 §4.3.2 的六个商品位置 + §4.3.5 评价回复 + §4.4 内容 + §4.1.10 建议/报告 + AI/客服。
 * 新增场景必须同时更新规则矩阵与单测，否则该场景下的文案会「零规则通过」。
 */
export const COMPLIANCE_SCENES = [
  'product_title',
  'product_selling_point',
  'product_detail',
  'product_tag',
  'review_reply',
  'cs_reply',
  'content',
  'advice',
  'report',
  'ai_output',
] as const;

export type ComplianceScene = (typeof COMPLIANCE_SCENES)[number];

/** 场景中文名（后台下拉与命中记录展示） */
export const COMPLIANCE_SCENE_LABELS: Record<ComplianceScene, string> = {
  product_title: '商品标题',
  product_selling_point: '商品卖点',
  product_detail: '商品详情',
  product_tag: '商品标签',
  review_reply: '评价回复',
  cs_reply: '客服话术',
  content: '内容文案',
  advice: '建议文案',
  report: '报告文案',
  ai_output: 'AI 生成文案',
};

/** 规则严重级别：block 命中即拦截；warn 只记录不拦（新词观察期用，本期全部 block） */
export type ComplianceSeverity = 'block' | 'warn';

export const COMPLIANCE_RULE_IDS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'] as const;

export type ComplianceRuleId = (typeof COMPLIANCE_RULE_IDS)[number];

export interface ComplianceRuleDefinition {
  id: ComplianceRuleId;
  name: string;
  description: string;
  severity: ComplianceSeverity;
  /** 适用场景白名单：不在列表里的场景不跑该规则（如剂量规则不跑商品场景） */
  scenes: readonly ComplianceScene[];
}

/** 全部场景（C1–C5、C7、C9 对任何文案都适用） */
const ALL_SCENES = COMPLIANCE_SCENES;

/** 商品与客服场景：C8「体质名称用作商品定位」只在这里拦（报告/建议里的体质名是合规表述） */
const COMMERCE_SCENES: readonly ComplianceScene[] = [
  'product_title',
  'product_selling_point',
  'product_detail',
  'product_tag',
  'review_reply',
  'cs_reply',
];

/** 医学语义文本：C6「剂量/服用量」只在这里拦（商品规格/客服报规格必须放行） */
const MEDICAL_TEXT_SCENES: readonly ComplianceScene[] = ['advice', 'report', 'ai_output'];

/**
 * C1 疾病/症状/证候（§4.3.2 禁疾病、症状、体征；附录 B 补充禁用词库）。
 * 刻意不收「过敏」：商品/客服的过敏原警示是法定必要信息，收进来会误杀。
 */
export const COMPLIANCE_DISEASE_TERMS = [
  '病症',
  '症状',
  '患者',
  '病人',
  '证型',
  '辨证',
  '主诉',
  '病程',
  '脾虚',
  '脾胃虚寒',
  '肝郁',
  '寒热虚实',
  '肾虚',
  '宫寒',
  '湿气重',
  '上火',
  '气血两虚',
  '高血压',
  '高血脂',
  '高血糖',
  '糖尿病',
  '冠心病',
  '脂肪肝',
  '痛风',
  '癌症',
  '肿瘤',
  '结石',
  '炎症',
  '感染',
  '贫血',
  '失眠',
  '便秘',
  '腹泻',
] as const;

/** C2 疗效与治疗承诺（附录 B 补充禁用词库；与 `AI_BANNED_PATTERNS` 叠加，重复由命中区间去重） */
export const COMPLIANCE_CURE_TERMS = [
  '治疗',
  '治愈',
  '根治',
  '疗效',
  '疗程',
  '处方',
  '方剂',
  '药方',
  '药效',
  '有效率',
  '包治',
  '必好',
  '特效',
  '康复',
  '预防',
  '防癌',
  '抗癌',
  '降糖',
  '降压',
  '降脂',
  '消炎',
  '杀菌',
  '诊断',
  '对症',
  '替代药物',
  '替代用药',
  '保证治愈',
  '保证有效',
] as const;

/** C3 脏腑功能/养生功效（附录 B：「祛湿、健脾、补气、养胃、安神、排毒」等一律不得作为商品卖点） */
export const COMPLIANCE_EFFICACY_TERMS = [
  '祛湿',
  '除湿',
  '健脾',
  '补气',
  '补血',
  '补气血',
  '养胃',
  '补肾',
  '护肝',
  '养肝',
  '润肺',
  '排毒',
  '安神',
  '增强免疫',
  '增强免疫力',
  '提高免疫',
  '改善睡眠',
  '调理',
  '养生调理',
  '抗衰老',
  '美白祛斑',
  '益气',
  '滋阴',
  '壮阳',
  '清热',
  '解毒',
  '活血',
  '祛风',
  '降火',
  '去火',
  '暖宫',
  '祛寒',
] as const;

/** C4 绝对化用语（广告法 §9 + 附录 B） */
export const COMPLIANCE_ABSOLUTE_TERMS = [
  '国家级',
  '最高级',
  '最佳',
  '最好',
  '顶级',
  '第一品牌',
  '全国第一',
  '销量第一',
  '100%',
  '百分之百',
  '永久',
  '彻底',
  '绝对',
  '唯一',
  '独家',
  '万能',
  '无副作用',
  '绝对安全',
] as const;

/** C5 药品/医疗器械对比（广告法 §17） */
export const COMPLIANCE_DRUG_TERMS = [
  '处方药',
  '非处方药',
  'OTC',
  '药字号',
  '械字号',
  '医用级',
  '药品级',
  '医院同款',
  '临床验证',
  '临床证明',
  '媲美药品',
  '等同于药品',
  '替代药物',
  '替代用药',
  '疗效堪比',
] as const;

/**
 * C6 剂量/服用量：上下文锚定的正则（必须同时出现「频次/用法」与「数值 + 单位」），
 * 因此商品规格「净含量 300g」不会命中——即使场景被误配到商品侧也不会大面积误杀。
 */
export const COMPLIANCE_DOSAGE_PATTERN =
  /(每日|每天|一日|每次|服用|口服|煎服|冲服|用量|剂量)[^。；;\n]{0,10}\d+(\.\d+)?\s*(g|mg|克|千克|毫升|ml|片|粒|钱|两)/i;

/** C8 体质基础名（去掉「质」）：「气虚」「痰湿」等在商品侧即「体质当作功效定位」 */
const CONSTITUTION_TERMS = CONSTITUTION_DIMENSIONS.map((dimension) =>
  CONSTITUTION_LABELS[dimension].replace(/质$/, ''),
);

/** 规则目录（顺序即返回顺序；ID 稳定，语义变更请换 ID 或升规则集版本） */
export const COMPLIANCE_RULES: readonly ComplianceRuleDefinition[] = [
  {
    id: 'C1',
    name: '疾病/症状/证候表述',
    description: '不得出现疾病名、症状、患者称谓、证型等医疗语义（§4.3.2、§4.4、附录 B）',
    severity: 'block',
    scenes: ALL_SCENES,
  },
  {
    id: 'C2',
    name: '疗效与治疗承诺',
    description:
      '不得出现治疗/治愈/疗效/疗程/处方，以及康复、预防、降糖降压降脂等医疗功效（§4.3.2、广告法 §17）',
    severity: 'block',
    scenes: ALL_SCENES,
  },
  {
    id: 'C3',
    name: '脏腑功能/养生功效',
    description: '不得出现祛湿、健脾、补气、排毒、改善睡眠等功效表述（§4.3.2、§4.5、附录 B）',
    severity: 'block',
    scenes: ALL_SCENES,
  },
  {
    id: 'C4',
    name: '绝对化用语',
    description: '不得使用国家级、最高级、最佳、100% 等绝对化用语（广告法 §9）',
    severity: 'block',
    scenes: ALL_SCENES,
  },
  {
    id: 'C5',
    name: '药品/医疗器械对比',
    description: '不得与药品、医疗器械对比或暗示医疗级别（广告法 §17、§4.3.2）',
    severity: 'block',
    scenes: ALL_SCENES,
  },
  {
    id: 'C6',
    name: '剂量/服用量',
    description: '建议/报告/AI 文案不得给出口服剂量（§5.3、T2.7 V7）；商品规格与客服报价不受此限',
    severity: 'block',
    scenes: MEDICAL_TEXT_SCENES,
  },
  {
    id: 'C7',
    name: '链接/品牌/导流',
    description: '不得出现链接、联系方式、第三方平台或价格符号（A3、§4.5 模式 2）',
    severity: 'block',
    scenes: ALL_SCENES,
  },
  {
    id: 'C8',
    name: '体质名称用作商品定位',
    description:
      '商品/评价/客服文案不得用体质名做功效定位（§4.3.2、§4.5）；报告与建议中的体质名为合规表述',
    severity: 'block',
    scenes: COMMERCE_SCENES,
  },
  {
    id: 'C9',
    name: 'HTML/脚本标记',
    description: '文案不得包含 HTML 标签、尖括号或 javascript: 伪协议（渲染层另有 escape）',
    severity: 'block',
    scenes: ALL_SCENES,
  },
];

export interface ComplianceHit {
  ruleId: ComplianceRuleId;
  ruleName: string;
  severity: ComplianceSeverity;
  scene: ComplianceScene;
  field: string;
  /** 命中的词或正则片段 */
  term: string;
  /** 在原文中的起始位置 */
  index: number;
  message: string;
}

export interface ComplianceScanResult {
  verdict: 'pass' | 'block';
  scene: ComplianceScene;
  field: string;
  ruleSetVersion: string;
  ruleSetFingerprint: string;
  hits: ComplianceHit[];
}

export interface ComplianceScanOptions {
  /** 来源字段名（商品标题 = title、详情 = detail…），只用于命中记录与定位，默认 text */
  field?: string;
  /** 关闭指定规则（仅测试/复审演练用，生产不传） */
  disabledRules?: readonly ComplianceRuleId[];
  /** 单条规则最多返回的命中数（默认 5，上限 20） */
  maxHitsPerRule?: number;
}

/** 适用场景判断（后台规则目录与接入方预检共用，避免各自复制矩阵） */
export function complianceRulesForScene(
  scene: ComplianceScene,
): readonly ComplianceRuleDefinition[] {
  return COMPLIANCE_RULES.filter((rule) => rule.scenes.includes(scene));
}

/** FNV-1a 32 位指纹：非加密哈希，仅用于确认「线上词库与评审版本一致」 */
function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/** 规则集指纹：规则目录 + 全部词表（词表顺序固定，改动即指纹变化） */
export function complianceRulesetFingerprint(): string {
  return fnv1a(
    JSON.stringify({
      version: COMPLIANCE_RULESET_VERSION,
      rules: COMPLIANCE_RULES,
      terms: [
        COMPLIANCE_DISEASE_TERMS,
        COMPLIANCE_CURE_TERMS,
        COMPLIANCE_EFFICACY_TERMS,
        COMPLIANCE_ABSOLUTE_TERMS,
        COMPLIANCE_DRUG_TERMS,
        CONSTITUTION_TERMS,
      ],
      patterns: [
        COMPLIANCE_DOSAGE_PATTERN.source,
        AI_LINK_OR_BRAND_PATTERN.source,
        AI_MARKUP_PATTERN.source,
        ...AI_BANNED_PATTERNS.map((pattern) => pattern.source),
        ...AI_FOREIGN_CONCLUSION_TERMS,
      ],
    }),
  );
}

/** 某个词在文本中的所有起始位置（大小写不敏感；上限用于截断超长文本的重复命中） */
function termIndexes(loweredText: string, term: string, limit: number): number[] {
  const loweredTerm = term.toLowerCase();
  if (loweredTerm.length === 0) {
    return [];
  }
  const indexes: number[] = [];
  let from = 0;
  while (indexes.length < limit) {
    const index = loweredText.indexOf(loweredTerm, from);
    if (index < 0) {
      break;
    }
    indexes.push(index);
    from = index + loweredTerm.length;
  }
  return indexes;
}

function scanRule(
  rule: ComplianceRuleDefinition,
  text: string,
  loweredText: string,
  scene: ComplianceScene,
  field: string,
  maxHitsPerRule: number,
): ComplianceHit[] {
  const hits: ComplianceHit[] = [];
  /** 已命中区间：长词先命中后，短词（补气 → 补气血）不再重复计入同一条规则 */
  const covered: Array<[number, number]> = [];

  const add = (term: string, index: number): void => {
    if (hits.length >= maxHitsPerRule) {
      return;
    }
    const end = index + Math.max(term.length, 1);
    if (covered.some(([start, stop]) => index < stop && end > start)) {
      return;
    }
    covered.push([index, end]);
    hits.push({
      ruleId: rule.id,
      ruleName: rule.name,
      severity: rule.severity,
      scene,
      field,
      term,
      index,
      message: `命中 ${rule.id} ${rule.name}「${term}」`,
    });
  };

  const addTerms = (terms: readonly string[]): void => {
    // 长词优先：命中「补气血」后不再重复计「补气」「补血」（同区间去重，保留更精确的词）
    const ordered = [...terms].sort((left, right) => right.length - left.length);
    for (const term of ordered) {
      for (const index of termIndexes(loweredText, term, maxHitsPerRule)) {
        add(term, index);
      }
    }
  };

  const addPattern = (pattern: RegExp): void => {
    const match = pattern.exec(text);
    if (match && match.index >= 0) {
      add(match[0], match.index);
    }
  };

  switch (rule.id) {
    case 'C1':
      addTerms(COMPLIANCE_DISEASE_TERMS);
      addTerms(AI_FOREIGN_CONCLUSION_TERMS);
      break;
    case 'C2':
      for (const pattern of AI_BANNED_PATTERNS) {
        addPattern(pattern);
      }
      addTerms(COMPLIANCE_CURE_TERMS);
      break;
    case 'C3':
      addTerms(COMPLIANCE_EFFICACY_TERMS);
      break;
    case 'C4':
      addTerms(COMPLIANCE_ABSOLUTE_TERMS);
      break;
    case 'C5':
      addTerms(COMPLIANCE_DRUG_TERMS);
      break;
    case 'C6':
      addPattern(COMPLIANCE_DOSAGE_PATTERN);
      break;
    case 'C7':
      addPattern(AI_LINK_OR_BRAND_PATTERN);
      break;
    case 'C8':
      addTerms(CONSTITUTION_TERMS);
      break;
    case 'C9':
      addPattern(AI_MARKUP_PATTERN);
      break;
    default:
      break;
  }

  return hits;
}

/**
 * 扫描一段文案：返回放行/拦截与命中明细。
 *
 * `verdict = 'block'` 当且仅当存在 `severity = 'block'` 的命中；`warn` 命中只记录不拦。
 * 空文本按「无命中」处理（长度/必填由接口层校验，引擎不重复做表单校验）。
 */
export function scanComplianceText(
  text: string,
  scene: ComplianceScene,
  options: ComplianceScanOptions = {},
): ComplianceScanResult {
  const field = options.field ?? 'text';
  const maxHitsPerRule = Math.min(Math.max(options.maxHitsPerRule ?? 5, 1), 20);
  const disabled = new Set<ComplianceRuleId>(options.disabledRules ?? []);
  const source = typeof text === 'string' ? text : '';
  const loweredText = source.toLowerCase();
  const hits: ComplianceHit[] = [];

  for (const rule of COMPLIANCE_RULES) {
    if (!rule.scenes.includes(scene) || disabled.has(rule.id)) {
      continue;
    }
    hits.push(...scanRule(rule, source, loweredText, scene, field, maxHitsPerRule));
  }

  return {
    verdict: hits.some((hit) => hit.severity === 'block') ? 'block' : 'pass',
    scene,
    field,
    ruleSetVersion: COMPLIANCE_RULESET_VERSION,
    ruleSetFingerprint: complianceRulesetFingerprint(),
    hits,
  };
}
