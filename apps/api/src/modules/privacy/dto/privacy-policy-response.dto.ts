import { ApiProperty } from '@nestjs/swagger';

/** 隐私政策正文小节：标题 + 段落（段落可含多条，用换行分隔） */
export class PrivacySectionDto {
  @ApiProperty({ example: '我们如何收集与使用信息', description: '小节标题' })
  heading!: string;

  @ApiProperty({ example: '仅收集实现功能所必需的信息…', description: '小节正文' })
  body!: string;
}

/** 个人信息收集项：用途、必要性、字段与保存期限逐项列明（PIPL 第十七条） */
export class PrivacyCollectedItemDto {
  @ApiProperty({ example: '健康与评测', description: '信息类别' })
  category!: string;

  @ApiProperty({ example: '限选式体质条目作答、评测结果、打卡记录', description: '采集字段' })
  fields!: string;

  @ApiProperty({ example: '体质判定与报告生成', description: '处理目的' })
  purpose!: string;

  @ApiProperty({ example: '敏感个人信息，需单独同意', description: '必要性 / 同意要求' })
  necessity!: string;

  @ApiProperty({ example: '用户删除或撤回同意后停止处理', description: '保存期限' })
  retention!: string;
}

/** 随包 SDK / 运行库清单：名称、提供方、用途、采集字段（需求 §9.3） */
export class PrivacySdkDto {
  @ApiProperty({
    example: 'HttpURLConnection（Android 平台网络栈）',
    description: 'SDK / 运行库名称',
  })
  name!: string;

  @ApiProperty({ example: 'Google / AOSP', description: '提供方' })
  provider!: string;

  @ApiProperty({ example: '请求本应用自有 API', description: '用途' })
  purpose!: string;

  @ApiProperty({
    example: '仅传输接口所需字段，不自行采集',
    description: '采集字段（无则明确写「不采集」）',
  })
  fields!: string;

  @ApiProperty({ example: '本地运行库，不向第三方上报', description: '补充说明' })
  note!: string;
}

/** 用户权利条目：查阅、复制、更正、删除、撤回同意、注销等 */
export class PrivacyRightDto {
  @ApiProperty({ example: '撤回同意', description: '权利名称' })
  title!: string;

  @ApiProperty({
    example: '可撤回健康数据单独同意，撤回后评测接口不再放行',
    description: '行使方式',
  })
  description!: string;
}

/** 隐私政策响应：版本与 T1.3 协议版本对齐，正文与 SDK 清单由服务端单一数据源提供 */
export class PrivacyPolicyResponseDto {
  @ApiProperty({
    example: '1.0.0',
    description: '隐私政策版本（与 agreement_version 中 privacy_policy 版本一致）',
  })
  version!: string;

  @ApiProperty({ example: '2026-11-29T00:00:00.000Z', description: '生效时间（ISO 8601）' })
  effectiveAt!: string;

  @ApiProperty({ example: '隐私政策', description: '标题' })
  title!: string;

  @ApiProperty({ description: '引言' })
  intro!: string;

  @ApiProperty({ type: [PrivacySectionDto], description: '正文小节' })
  sections!: PrivacySectionDto[];

  @ApiProperty({ type: [PrivacyCollectedItemDto], description: '按类别列明的收集项' })
  collectedItems!: PrivacyCollectedItemDto[];

  @ApiProperty({
    example: '一期未接入任何第三方统计、广告、推送、人脸/舌象识别 SDK',
    description: 'SDK 总体声明',
  })
  sdkStatement!: string;

  @ApiProperty({ type: [PrivacySdkDto], description: '随包 SDK / 运行库清单' })
  sdks!: PrivacySdkDto[];

  @ApiProperty({ type: [PrivacyRightDto], description: '用户权利与行使路径' })
  rights!: PrivacyRightDto[];

  @ApiProperty({ example: '反馈邮箱：privacy@example.com（演示占位）', description: '联系方式' })
  contact!: string;

  @ApiProperty({ example: '演示版：正式发布前须经法务审核并替换占位信息', description: '演示声明' })
  disclaimer!: string;
}
