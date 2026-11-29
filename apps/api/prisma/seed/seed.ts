import { AuthProvider, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

  console.log(`seed ok: user=${user.id}`);
}

void main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
