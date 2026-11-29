import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';
import { IdentityService } from '../src/modules/auth/identity.service';
import { MockSmsProvider, SMS_PROVIDER } from '../src/modules/auth/sms/sms-provider';
import { SMS_DAILY_LIMIT } from '../src/modules/auth/sms.service';

const PHONE = '13911112222';
const PHONE_CAP = '13933334444';
const PHONE_BIND = '13955556666';

describe('验证码登录与身份模型（T1.1 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let sms: MockSmsProvider;

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    sms = app.get<MockSmsProvider>(SMS_PROVIDER);
  });

  afterAll(async () => {
    const phones = [PHONE, PHONE_CAP, PHONE_BIND];
    await prisma.smsCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: phones } } });
    const identities = await prisma.identity.findMany({
      where: { externalId: { in: phones } },
      select: { userId: true },
    });
    await prisma.identity.deleteMany({
      where: { userId: { in: identities.map((i) => i.userId) } },
    });
    await prisma.user.deleteMany({ where: { id: { in: identities.map((i) => i.userId) } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('发码成功；同号 60s 内二次请求被拒（429 RATE_LIMITED）', async () => {
    await request(app.getHttpServer()).post('/v1/auth/sms/send').send({ phone: PHONE }).expect(200);
    const again = await request(app.getHttpServer())
      .post('/v1/auth/sms/send')
      .send({ phone: PHONE })
      .expect(429);
    expect(again.body.code).toBe('RATE_LIMITED');
  });

  it('非法手机号 → 400 VALIDATION_ERROR', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/auth/sms/send')
      .send({ phone: '123' })
      .expect(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('单日上限：当日已发满 SMS_DAILY_LIMIT 条后被拒（429）', async () => {
    // 取今日内、且在 60s 冷却期之外的时间点（跨午夜安全）
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const sentAt = new Date(Math.max(dayStart.getTime() + 1000, Date.now() - 2 * 60 * 60 * 1000));
    await prisma.smsSendRecord.createMany({
      data: Array.from({ length: SMS_DAILY_LIMIT }, () => ({ phone: PHONE_CAP, sentAt })),
    });
    const res = await request(app.getHttpServer())
      .post('/v1/auth/sms/send')
      .send({ phone: PHONE_CAP })
      .expect(429);
    expect(res.body.code).toBe('RATE_LIMITED');
  });

  it('验证码错误 → 401 UNAUTHORIZED', async () => {
    const wrongCode = String((Number(sms.lastCode(PHONE)) + 1) % 1_000_000).padStart(6, '0');
    const res = await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone: PHONE, code: wrongCode, deviceId: 'device-e2e-t11' })
      .expect(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('验证码过期 → 401 UNAUTHORIZED', async () => {
    const expiredCode = String((Number(sms.lastCode(PHONE)) + 2) % 1_000_000).padStart(6, '0');
    await prisma.smsCode.create({
      data: { phone: PHONE, code: expiredCode, expiresAt: new Date(Date.now() - 1000) },
    });
    await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone: PHONE, code: expiredCode, deviceId: 'device-e2e-t11' })
      .expect(401);
  });

  it('登录成功：userId 为内部 user_id（非手机号）；验证码一次性（重放被拒）', async () => {
    const code = sms.lastCode(PHONE);
    expect(code).toBeDefined();
    const res = await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone: PHONE, code, deviceId: 'device-e2e-t11' })
      .expect(200);
    const userId: string = res.body.userId;
    expect(userId).toBeTruthy();
    expect(userId).not.toBe(PHONE); // 手机号非唯一主键

    const identity = await prisma.identity.findUnique({
      where: { provider_externalId: { provider: 'phone', externalId: PHONE } },
    });
    expect(identity?.userId).toBe(userId);

    // 同一验证码重放 → 401
    await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone: PHONE, code, deviceId: 'device-e2e-t11' })
      .expect(401);

    // 再次登录（新验证码）→ 同一 user_id
    const secondCode = String((Number(code) + 3) % 1_000_000).padStart(6, '0');
    await prisma.smsCode.create({
      data: { phone: PHONE, code: secondCode, expiresAt: new Date(Date.now() + 300_000) },
    });
    const res2 = await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone: PHONE, code: secondCode, deviceId: 'device-e2e-t11' })
      .expect(200);
    expect(res2.body.userId).toBe(userId);
  });

  it('同一 user 可挂 phone 与 wxmini 两个 identity（§2.5-1）', async () => {
    await request(app.getHttpServer())
      .post('/v1/auth/sms/send')
      .send({ phone: PHONE_BIND })
      .expect(200);
    const code = sms.lastCode(PHONE_BIND);
    const res = await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone: PHONE_BIND, code, deviceId: 'device-e2e-t11-bind' })
      .expect(200);
    const userId: string = res.body.userId;

    await app
      .get(IdentityService)
      .attachIdentity(userId, 'wxmini', 'wx_openid_t11_demo', 'wx_unionid_t11_demo');
    const identities = await prisma.identity.findMany({ where: { userId } });
    expect(identities).toHaveLength(2);
    expect(identities.map((i) => i.provider).sort()).toEqual(['phone', 'wxmini']);
    // 手机号只存在于 identity.external_id，不是 user 主键
    expect(identities.find((i) => i.provider === 'phone')?.externalId).toBe(PHONE_BIND);
  });
});
