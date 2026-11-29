import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { signToken } from '../src/modules/auth/token.service';

const PHONE = '13977778888';
const DEVICE = 'device-e2e-t12';

describe('会话与令牌（T1.2 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
  });

  afterAll(async () => {
    const identities = await prisma.identity.findMany({
      where: { externalId: PHONE },
      select: { userId: true },
    });
    const userIds = identities.map((i) => i.userId);
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: PHONE } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: PHONE } });
    await prisma.identity.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
    await app.close();
  });

  async function login(deviceId: string = DEVICE): Promise<{
    userId: string;
    accessToken: string;
    refreshToken: string;
  }> {
    // 直插验证码，避免发码频控影响用例独立性（发码链路已在 auth e2e 覆盖）
    const code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
    await prisma.smsCode.create({
      data: { phone: PHONE, code, expiresAt: new Date(Date.now() + 300_000) },
    });
    const res = await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone: PHONE, code, deviceId })
      .expect(200);
    return res.body;
  }

  it('登录返回令牌对；Bearer access 可访问 /me（返回内部 userId + sessionId）', async () => {
    const { userId, accessToken, refreshToken } = await login();
    expect(accessToken).toBeTruthy();
    expect(refreshToken).toBeTruthy();

    const me = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(me.body.userId).toBe(userId);
    expect(me.body.sessionId).toBeTruthy();
  });

  it('access 过期 → 401；refresh（同设备）成功换新令牌（验收：过期刷新成功）', async () => {
    const { userId, refreshToken } = await login();
    const session = await prisma.session.findFirst({
      where: { userId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    const expiredAccess = signToken(
      { sub: userId, sid: session!.id },
      loadEnv().AUTH_TOKEN_SECRET,
      -10,
    );

    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('authorization', `Bearer ${expiredAccess}`)
      .expect(401);

    const refreshed = await request(app.getHttpServer())
      .post('/v1/auth/token/refresh')
      .send({ refreshToken, deviceId: DEVICE })
      .expect(200);
    expect(refreshed.body.accessToken).toBeTruthy();
    expect(refreshed.body.refreshToken).toBeTruthy();

    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('authorization', `Bearer ${refreshed.body.accessToken}`)
      .expect(200);
  });

  it('refresh 设备不匹配 → 401', async () => {
    const { refreshToken } = await login();
    const res = await request(app.getHttpServer())
      .post('/v1/auth/token/refresh')
      .send({ refreshToken, deviceId: 'other-device' })
      .expect(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('refresh 轮换：旧 refresh 用过一次后失效', async () => {
    const { refreshToken } = await login();
    await request(app.getHttpServer())
      .post('/v1/auth/token/refresh')
      .send({ refreshToken, deviceId: DEVICE })
      .expect(200);
    await request(app.getHttpServer())
      .post('/v1/auth/token/refresh')
      .send({ refreshToken, deviceId: DEVICE })
      .expect(401);
  });

  it('登出后旧 access 与旧 refresh 一律失效（验收：撤销后旧 token 失效）', async () => {
    const { userId, accessToken, refreshToken } = await login();
    await request(app.getHttpServer()).post('/v1/auth/logout').send({ refreshToken }).expect(200);

    // 旧 access → /me 401
    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(401);
    // 旧 refresh → 401
    await request(app.getHttpServer())
      .post('/v1/auth/token/refresh')
      .send({ refreshToken, deviceId: DEVICE })
      .expect(401);

    const revoked = await prisma.session.findFirst({
      where: { userId, revokedAt: { not: null } },
    });
    expect(revoked).not.toBeNull();
  });

  it('缺 Bearer / 伪造 token → 401', async () => {
    await request(app.getHttpServer()).get('/v1/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('authorization', 'Bearer a.b.c')
      .expect(401);
  });
});
