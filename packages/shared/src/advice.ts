/**
 * 建议条目库枚举与限额（T2.5，需求 §4.1.10 健康建议页四分区 + §4.3 药材白名单）。
 *
 * 约束：
 * - 四分区固定顺序、不可自由新增；
 * - 食材/药材只能从《既是食品又是中药材的物质目录》白名单里按 code 选择（运营不可自由输入）；
 * - 建议区不挂商品：结构里没有品牌、链接、价格字段（§4.1.10 允许/禁止表）。
 */

export const ADVICE_PARTITIONS = ['diet', 'routine', 'exercise', 'emotion'] as const;

export type AdvicePartition = (typeof ADVICE_PARTITIONS)[number];

/** 四分区中文名（顺序即展示顺序） */
export const ADVICE_PARTITION_LABELS: Record<AdvicePartition, string> = {
  diet: '饮食建议',
  routine: '起居建议',
  exercise: '运动建议',
  emotion: '情志建议',
};

/** 建议条目限额（结构层兜底，超限由接口返回 400） */
export const ADVICE_LIMITS = {
  titleMax: 20,
  bodyMax: 200,
  maxEntriesPerPartition: 20,
} as const;

/** 食材白名单目录标识（《既是食品又是中药材的物质目录》，附录 A-15） */
export const FOOD_CATALOG = 'food_medicine_catalog';
export const FOOD_CATALOG_LABEL = '《既是食品又是中药材的物质目录》';

/** 建议库标识（一期一套） */
export const ADVICE_LIBRARY_CODE = 'default';

export function isAdvicePartition(value: unknown): value is AdvicePartition {
  return typeof value === 'string' && (ADVICE_PARTITIONS as readonly string[]).includes(value);
}
