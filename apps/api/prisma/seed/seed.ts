import { AdminRole, AgreementCode, AuthProvider, PrismaClient } from '@prisma/client';

import {
  computeScaleChecksum,
  PLACEHOLDER_VERSION,
  placeholderQuestions,
  SCALE_CODE,
} from '../../src/modules/scale/scale-checksum';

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

  console.log(
    `seed ok: user=${user.id} agreements=${agreementSeeds.length} admin=system_admin scale=${scaleVersion}`,
  );
}

void main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
