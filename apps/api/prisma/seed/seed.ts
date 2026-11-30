import {
  AdminRole,
  AgreementCode,
  AuthProvider,
  BodyPart,
  Prisma,
  PrismaClient,
} from '@prisma/client';
import { ADVICE_LIBRARY_CODE, AI_OUTPUT_SCHEMA_VERSION } from '@tizhi/shared';

import { computeAdviceChecksum } from '../../src/modules/advice/advice.service';
import { AI_PROMPT_CODE, computePromptChecksum } from '../../src/modules/ai/ai.service';
import {
  computeTemplateChecksum,
  type ReportLayout,
} from '../../src/modules/report/report-renderer';
import { REPORT_TEMPLATE_CODE } from '../../src/modules/report/report.service';
import {
  computeScaleChecksum,
  PLACEHOLDER_VERSION,
  placeholderQuestions,
  SCALE_CODE,
} from '../../src/modules/scale/scale-checksum';
import { ensureDemoCatalog } from './demo-catalog';

const prisma = new PrismaClient();

/**
 * 占位量表（T2.1）：27 题占位题库，仅用于打通链路；真题待 GB/T 46939—2025 正文替换。
 * 同版本 checksum 变化即报错——配置变更必须递增 version（验收：版本号随配置变更递增）。
 */
async function ensurePlaceholderScale(): Promise<string> {
  const questions = placeholderQuestions();
  const checksum = computeScaleChecksum({ code: SCALE_CODE, questions });
  const existing = await prisma.scaleVersion.findUnique({
    where: { code_version: { code: SCALE_CODE, version: PLACEHOLDER_VERSION } },
  });

  if (existing) {
    if (existing.checksum !== checksum) {
      throw new Error(
        `量表内容已变更（checksum ${existing.checksum.slice(0, 8)} → ${checksum.slice(0, 8)}）：` +
          '必须递增版本号后再发布，禁止原地改题',
      );
    }
    return PLACEHOLDER_VERSION;
  }

  await prisma.scaleVersion.create({
    data: {
      code: SCALE_CODE,
      version: PLACEHOLDER_VERSION,
      status: 'published',
      placeholder: true,
      checksum,
      questionCount: questions.length,
      note: '占位题库（27 题）：真题待 GB/T 46939—2025 正文替换；替换时升版本并置 placeholder=false',
      publishedAt: new Date('2026-11-29T00:00:00.000Z'),
      questions: {
        create: questions.map((question) => ({
          seq: question.seq,
          dimension: question.dimension,
          reverse: question.reverse,
          stem: question.stem,
          options: { create: question.options },
        })),
      },
    },
  });
  return PLACEHOLDER_VERSION;
}

/** 占位默认部位：按体质取 §4.1.5 表里的主部位（真题到位后随映射表一并重配） */
const DEFAULT_BODY_PART: Record<string, BodyPart> = {
  pinghe: 'full_body',
  qixu: 'limbs',
  yangxu: 'limbs',
  yinxu: 'hands_feet',
  tanshi: 'abdomen',
  shire: 'face',
  xueyu: 'skin',
  qiyu: 'chest',
  tebing: 'nose',
};

/**
 * 标签映射（T2.3）：每题一条占位短语 + 默认部位；已存在的映射不覆盖（保留后台改动）。
 * 短语库是封闭枚举：后台只能引用库内 code，写入非枚举值会被接口拒绝。
 */
async function ensureLabelMappings(version: string): Promise<number> {
  const scaleVersion = await prisma.scaleVersion.findUnique({
    where: { code_version: { code: SCALE_CODE, version } },
    select: { id: true, questions: { select: { seq: true, dimension: true } } },
  });
  if (!scaleVersion) {
    throw new Error('量表版本缺失，无法生成标签映射');
  }

  let created = 0;
  for (const question of scaleVersion.questions) {
    const code = `q${question.seq}`;
    await prisma.labelPhrase.upsert({
      where: { code },
      update: {},
      create: { code, text: `【占位】第 ${question.seq} 题表现标签（真题待替换）` },
    });
    const existing = await prisma.questionLabelMapping.findUnique({
      where: {
        versionId_questionSeq: { versionId: scaleVersion.id, questionSeq: question.seq },
      },
    });
    if (existing) {
      continue;
    }
    await prisma.questionLabelMapping.create({
      data: {
        versionId: scaleVersion.id,
        questionSeq: question.seq,
        dimension: question.dimension,
        bodyPart: DEFAULT_BODY_PART[question.dimension] ?? 'full_body',
        phraseCode: code,
      },
    });
    created += 1;
  }
  return created;
}

/** 食材白名单（T2.5）：先落 12 个常见药食同源食材；名称需按《既是食品又是中药材的物质目录》人工核对 */
const FOOD_SEEDS = [
  { code: 'yam', name: '山药', category: '药食同源' },
  { code: 'lotus_seed', name: '莲子', category: '药食同源' },
  { code: 'adzuki', name: '赤小豆', category: '谷豆' },
  { code: 'job_tears', name: '薏苡仁', category: '谷豆' },
  { code: 'poria', name: '茯苓', category: '药食同源' },
  { code: 'jujube', name: '大枣', category: '果' },
  { code: 'ginger', name: '生姜', category: '药食同源' },
  { code: 'goji', name: '枸杞子', category: '药食同源' },
  { code: 'black_sesame', name: '黑芝麻', category: '谷豆' },
  { code: 'hawthorn', name: '山楂', category: '果' },
  { code: 'lily', name: '百合', category: '药食同源' },
  { code: 'longan', name: '龙眼肉', category: '果' },
] as const;

/** 占位建议条目（四分区各 2 条）：正式文案待内容确认；饮食条目只引用白名单食材 */
const ADVICE_ENTRY_SEEDS = [
  {
    entryCode: 'diet_all_01',
    partition: 'diet',
    title: '【占位】饮食清淡适量',
    body: '可适量选择赤小豆、薏苡仁等常见食材，做法清淡，注意适量。',
    foodCodes: ['adzuki', 'job_tears'],
    suitable: [],
    sortOrder: 1,
  },
  {
    entryCode: 'diet_qixu_01',
    partition: 'diet',
    title: '【占位】饮食温和易消化',
    body: '可适量选择山药、莲子等常见食材，做法以蒸煮为主。',
    foodCodes: ['yam', 'lotus_seed'],
    suitable: ['qixu'],
    sortOrder: 2,
  },
  {
    entryCode: 'routine_all_01',
    partition: 'routine',
    title: '【占位】保持规律作息',
    body: '建议固定入睡与起床时间，保持作息规律。',
    foodCodes: [],
    suitable: [],
    sortOrder: 1,
  },
  {
    entryCode: 'routine_qixu_01',
    partition: 'routine',
    title: '【占位】注意保暖与休息',
    body: '注意保暖，避免长时间熬夜，午后可适当休息。',
    foodCodes: [],
    suitable: ['qixu'],
    sortOrder: 2,
  },
  {
    entryCode: 'exercise_all_01',
    partition: 'exercise',
    title: '【占位】舒缓运动日常练习',
    body: '八段锦动作舒缓，适合日常练习，量力而行。',
    foodCodes: [],
    suitable: [],
    sortOrder: 1,
  },
  {
    entryCode: 'exercise_qixu_01',
    partition: 'exercise',
    title: '【占位】低强度活动为主',
    body: '可选择快走或拉伸，强度以微微出汗为宜。',
    foodCodes: [],
    suitable: ['qixu'],
    sortOrder: 2,
  },
  {
    entryCode: 'emotion_all_01',
    partition: 'emotion',
    title: '【占位】尝试放松练习',
    body: '可尝试深呼吸练习，帮助放松，保持日常兴趣。',
    foodCodes: [],
    suitable: [],
    sortOrder: 1,
  },
  {
    entryCode: 'emotion_qiyu_01',
    partition: 'emotion',
    title: '【占位】安排兴趣活动',
    body: '可安排喜欢的兴趣活动，与朋友交流，帮助舒缓情绪。',
    foodCodes: [],
    suitable: ['qiyu'],
    sortOrder: 2,
  },
] as const;

/** 建议条目库（T2.5）：12 个白名单食材 + 0.1.0 占位版本（四分区各 2 条） */
async function ensureAdviceLibrary(): Promise<{ version: string; entries: number }> {
  for (const food of FOOD_SEEDS) {
    await prisma.foodItem.upsert({
      where: { code: food.code },
      update: { name: food.name, category: food.category },
      create: { code: food.code, name: food.name, category: food.category },
    });
  }

  const version = '0.1.0';
  const existing = await prisma.adviceVersion.findUnique({
    where: { code_version: { code: ADVICE_LIBRARY_CODE, version } },
  });
  if (existing) {
    const count = await prisma.adviceEntry.count({ where: { versionId: existing.id } });
    return { version, entries: count };
  }

  const entries = ADVICE_ENTRY_SEEDS.map((entry) => ({
    entryCode: entry.entryCode,
    partition: entry.partition,
    title: entry.title,
    body: entry.body,
    foodCodes: [...entry.foodCodes],
    suitableDimensions: [...entry.suitable],
    sortOrder: entry.sortOrder,
  }));

  await prisma.adviceVersion.create({
    data: {
      code: ADVICE_LIBRARY_CODE,
      version,
      status: 'published',
      checksum: computeAdviceChecksum(entries),
      note: '占位建议条目（四分区各 2 条）：正式建议文案待内容确认；食材名需按目录核对',
      publishedAt: new Date('2026-11-29T00:00:00.000Z'),
      entries: { create: entries },
    },
  });
  return { version, entries: entries.length };
}

/**
 * 报告模板（T2.6）：默认模板 v1（浅色、区块声明序）。
 * 版式参数之外的一切（AI 标识/标准依据/非诊断/生成时间/AI 分工）由渲染器硬编码，模板改不了。
 */
async function ensureReportTemplate(): Promise<string> {
  const version = '1';
  const existing = await prisma.reportTemplate.findUnique({
    where: { code_version: { code: REPORT_TEMPLATE_CODE, version } },
  });
  if (existing) {
    return version;
  }
  const layout: ReportLayout = {
    theme: 'light',
    showBasicInfo: true,
    showHistoryEntry: true,
  };
  await prisma.reportTemplate.create({
    data: {
      code: REPORT_TEMPLATE_CODE,
      version,
      status: 'published',
      layout: layout as Prisma.InputJsonValue,
      checksum: computeTemplateChecksum(layout),
      note: '默认报告模板 v1：只含版式参数；合规必填元素由渲染器硬编码',
      publishedAt: new Date('2026-11-29T00:00:00.000Z'),
    },
  });
  return version;
}

/**
 * AI 提示词（T2.7）：默认提示词 v1（published，占位）。
 * 提示词既是「代码资产」也是「版本化配置」：改动必须新建版本，已发布版本由 checksum 冻结。
 * 占位文案只做方向性约束，真实模型联调后再优化并升版本。
 */
async function ensureAiPrompt(): Promise<string> {
  const version = '1';
  const existing = await prisma.aiPromptVersion.findUnique({
    where: { code_version: { code: AI_PROMPT_CODE, version } },
  });
  if (existing) {
    return version;
  }
  const systemPrompt = [
    '你是中医体质评测报告的文字编辑，只能改写给定内容，不得做医学判断。',
    '禁止：新增体质或病名、给出诊断或疗效承诺、出现剂量/疗程/处方、出现链接/品牌/联系方式。',
    '只输出 JSON：{"interpretation": "≤200字通俗解读", "suggestions": [{"entryCode": "给定条目之一", "body": "≤200字改写"}]}。',
    'suggestions 只能引用给定条目，不得新增或重复。',
  ].join('\n');
  const userTemplate = [
    '结论要素：',
    '{{conclusion}}',
    '',
    '可改写的建议条目（entryCode: 正文）：',
    '{{advice}}',
    '',
    '年龄段：{{ageBand}}',
  ].join('\n');

  await prisma.aiPromptVersion.create({
    data: {
      code: AI_PROMPT_CODE,
      version,
      status: 'published',
      systemPrompt,
      userTemplate,
      outputSchema: AI_OUTPUT_SCHEMA_VERSION,
      checksum: computePromptChecksum({ systemPrompt, userTemplate }),
      note: '占位提示词 v1：待真实模型联调后优化；改动必须升版本',
      publishedAt: new Date('2026-11-29T00:00:00.000Z'),
    },
  });
  return version;
}

/**
 * seed 框架入口（演示数据，非生产数据）。
 * 演示账号模型解耦（§2.5-1）：同一 user 挂 phone 与 wxmini 两个 identity。
 */
async function main(): Promise<void> {
  const user = await prisma.user.upsert({
    where: { id: 'demo_user_0001' },
    update: {},
    create: { id: 'demo_user_0001' },
  });

  for (const identity of [
    { provider: AuthProvider.phone, externalId: '13800000000' },
    { provider: AuthProvider.wxmini, externalId: 'wxmini_openid_demo', unionid: 'wx_unionid_demo' },
  ]) {
    await prisma.identity.upsert({
      where: {
        provider_externalId: { provider: identity.provider, externalId: identity.externalId },
      },
      update: {},
      create: { ...identity, userId: user.id },
    });
  }

  // 协议版本（T1.3）：健康数据需单独同意（§9.1），不得与隐私政策打包勾选
  const agreementSeeds = [
    { code: AgreementCode.privacy_policy, title: '隐私政策', requiresSeparateConsent: false },
    { code: AgreementCode.user_agreement, title: '用户协议', requiresSeparateConsent: false },
    { code: AgreementCode.health_data, title: '健康数据单独同意', requiresSeparateConsent: true },
  ];
  for (const agreement of agreementSeeds) {
    await prisma.agreementVersion.upsert({
      where: { code_version: { code: agreement.code, version: '1.0.0' } },
      update: {
        title: agreement.title,
        requiresSeparateConsent: agreement.requiresSeparateConsent,
      },
      create: {
        ...agreement,
        version: '1.0.0',
        effectiveAt: new Date('2026-11-29T00:00:00.000Z'),
      },
    });
  }

  // 后台角色（T1.5）：演示账号挂系统管理员，便于本地/联调直接进后台
  await prisma.adminAssignment.upsert({
    where: { userId: user.id },
    update: { role: AdminRole.system_admin },
    create: { userId: user.id, role: AdminRole.system_admin, grantedBy: 'seed' },
  });

  const scaleVersion = await ensurePlaceholderScale();
  const labelCount = await ensureLabelMappings(scaleVersion);
  const adviceLib = await ensureAdviceLibrary();
  const templateVersion = await ensureReportTemplate();
  const promptVersion = await ensureAiPrompt();
  // 演示商品目录默认不写：CI 在同一个库上跑 e2e（前台用例断言"只有自己造的数据"），
  // 演示环境显式 `SEED_DEMO_CATALOG=true pnpm --filter api db:seed` 才落库。
  const catalog =
    process.env.SEED_DEMO_CATALOG === 'true'
      ? await ensureDemoCatalog(prisma)
      : { products: 0, skus: 0, categories: 0, tags: 0 };

  console.log(
    `seed ok: user=${user.id} agreements=${agreementSeeds.length} admin=system_admin ` +
      `scale=${scaleVersion} labels=${labelCount} advice=${adviceLib.version}(${adviceLib.entries}) ` +
      `reportTemplate=${templateVersion} aiPrompt=${promptVersion} ` +
      `catalog=${catalog.products}products/${catalog.skus}skus/${catalog.categories}categories/${catalog.tags}tags`,
  );
}

void main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
