/**
 * AI 降级预置文案（T2.7，需求 §4.1.7「失败兜底」、§8.2「超时降级不阻塞报告」）。
 *
 * 为什么放在代码里（而非数据库）：预置文案与词库同属**合规内容资产**，改动必须走 PR 评审；
 * 后台可编辑会让「未评审的疗效表述」直接进入报告，违反 §8.1 内容安全要求。
 *
 * 文案口径：只描述倾向与生活方向——不出现疗效承诺、剂量、品牌导流、诊断性病名；
 * 也不出现体质名以外的判断（避免与规则引擎结论冲突）。
 */
import { CONSTITUTION_DIMENSIONS, type ConstitutionDimension } from './scoring';

/** 预置文案版本：文案改动即升版本，落留痕便于回溯「当时用的哪版兜底」 */
export const FALLBACK_TEXTS_VERSION = '1';

/** 九体质预置解读（主体质决定用哪一条） */
export const FALLBACK_INTERPRETATIONS: Record<ConstitutionDimension, string> = {
  pinghe: '整体状态较为平衡，保持规律作息、均衡饮食与适量运动即可。',
  qixu: '容易感觉疲乏、气短，日常生活中注意劳逸结合，活动量循序渐进增加。',
  yangxu: '比较怕冷、手脚偏凉，注意保暖，少吃生冷食物，适度晒太阳。',
  yinxu: '容易口干、手足心热，注意补充水分，少熬夜，少吃辛辣。',
  tanshi: '容易觉得身体沉重、腹部胀满，注意少吃油腻甜食，保持规律运动。',
  shire: '容易面部出油、口苦，注意饮食清淡，少喝酒，避免熬夜。',
  xueyu: '容易出现肤色暗沉、局部刺痛，注意适度活动，避免久坐。',
  qiyu: '容易情绪低落、胸胁胀闷，注意情绪调节，多与亲友交流，保持规律作息。',
  tebing: '容易出现过敏、打喷嚏，注意避开已知过敏原，外出做好防护。',
};

/** 九维度全未达判定阈值时使用 */
export const FALLBACK_INTERPRETATIONS_NONE =
  '各项得分均未达到判定阈值，保持规律作息与均衡饮食即可。';

/**
 * 按结论维度取预置解读：`dimensions` 顺序为「主体质在前、兼夹在后」，
 * 空数组表示全维度未达阈值。
 */
export function fallbackInterpretation(dimensions: readonly string[]): string {
  const primary = dimensions[0];
  if (
    primary &&
    (CONSTITUTION_DIMENSIONS as readonly string[]).includes(primary) &&
    FALLBACK_INTERPRETATIONS[primary as ConstitutionDimension]
  ) {
    return FALLBACK_INTERPRETATIONS[primary as ConstitutionDimension];
  }
  return FALLBACK_INTERPRETATIONS_NONE;
}
