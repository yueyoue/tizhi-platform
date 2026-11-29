/**
 * 身体部位与标签映射枚举（T2.3，需求 §4.1.5）。
 *
 * 约束：
 * - 部位（3D 标注部位）与标签短语都是**封闭枚举**：后台只能下拉选择，不能自由输入；
 * - 标签一律是「表现描述」，不得出现「脾虚湿盛」「肝郁气滞」等证候名（§4.1.5 规则 3）；
 * - 每个部位最多展示 2–3 个标签（超出折叠，避免一屏十几个标签拥挤，§4.1.5 规则 2）。
 */

/** 3D 标注部位（取自 §4.1.5 表格的「3D 标注部位」列） */
export const BODY_PARTS = [
  'full_body',
  'limbs',
  'abdomen',
  'hands_feet',
  'mouth',
  'chest',
  'face',
  'skin',
  'lower_abdomen',
  'nose',
  'emotion',
] as const;

export type BodyPart = (typeof BODY_PARTS)[number];

/** 部位中文名（结果页与后台展示用；分类用「身体感受」体系，不用中医十问类目） */
export const BODY_PART_LABELS: Record<BodyPart, string> = {
  full_body: '全身',
  limbs: '四肢',
  abdomen: '腹',
  hands_feet: '手足',
  mouth: '口',
  chest: '胸胁',
  face: '面部',
  skin: '皮肤',
  lower_abdomen: '下腹',
  nose: '鼻',
  emotion: '情绪区',
};

/** 每个部位最多点亮的标签数（§4.1.5 规则 2） */
export const MAX_LABELS_PER_BODY_PART = 3;

export function isBodyPart(value: unknown): value is BodyPart {
  return typeof value === 'string' && (BODY_PARTS as readonly string[]).includes(value);
}
