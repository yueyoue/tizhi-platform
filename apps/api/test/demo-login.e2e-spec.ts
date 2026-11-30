import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';
import { loadEnv } from '../src/config/env';

const DEMO_PHONE = '13900000000';
const DEVICE = 'device-demo-t311';

/**
 * 演示账号直达（T3.11-B0）：免短信换 token，仅 DEMO_LOGIN_ENABLED=true 时开放。
 *
 * 覆盖：开关关闭 404（不暴露入口）、开启后登录成功且 token 可访问受保护接口、
 * 同手机号幂等复用同一 user、手机号格式校验、生产环境禁止开启。
 */
describe('演示账号直达登录（T3.11-B0）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  const originalFlag = process.env.DEMO_LOGIN_ENABLED;

  beforeAll(async () => {
    process.env.DEMO_LOGIN_ENABLED = 'false';
    app = await createApp();
    prisma = new PrismaClient();
  });

  afterAll(async () => {
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
    await app.close();
    if (originalFlag === undefined) {
      delete process.env.DEMO_LOGIN_ENABLED;
    } else {
      process.env.DEMO_LOGIN_ENABLED = originalFlag;
    }
  });

  it('开关关闭时返回 404，不暴露演示入口', async () => {
    process.env.DEMO_LOGIN_ENABLED = 'false';
    await request(app.getHttpServer())
      .post('/v1/auth/demo-login')
      .send({ phone: DEMO_PHONE, deviceId: DEVICE })
      .expect(404);
  });

  it('开启后免短信登录，token 可访问受保护接口；同手机号幂等', async () => {
    process.env.DEMO_LOGIN_ENABLED = 'true';
    const first = await request(app.getHttpServer())
      .post('/v1/auth/demo-login')
      .send({ phone: DEMO_PHONE, deviceId: DEVICE })
      .expect(200);

    expect(first.body.userId).toBeTruthy();
    expect(first.body.accessToken).toBeTruthy();
    expect(first.body.refreshToken).toBeTruthy();
    expect(first.body.expiresIn).toBeGreaterThan(0);
    createdUserIds.push(first.body.userId);

    const cart = await request(app.getHttpServer())
      .get('/v1/cart')
      .set({ authorization: `Bearer ${first.body.accessToken}` })
      .expect(200);
    expect(cart.body.items).toEqual([]);

    const again = await request(app.getHttpServer())
      .post('/v1/auth/demo-login')
      .send({ phone: DEMO_PHONE, deviceId: DEVICE })
      .expect(200);
    expect(again.body.userId).toBe(first.body.userId);
  });

  it('手机号格式非法返回 400', async () => {
    process.env.DEMO_LOGIN_ENABLED = 'true';
    await request(app.getHttpServer())
      .post('/v1/auth/demo-login')
      .send({ phone: '12345', deviceId: DEVICE })
      .expect(400);
  });

  it('生产环境禁止开启演示登录（env 校验拦截）', () => {
    expect(() =>
      loadEnv({
        ...process.env,
        NODE_ENV: 'production',
        DEMO_LOGIN_ENABLED: 'true',
        DATABASE_URL: 'postgresql://postgres:test@localhost:5432/test',
        LLM_PROVIDER: 'openai-compatible',
        PAYMENT_PROVIDER: 'wechat',
        WECHAT_APPID: 'wx-app',
        WECHAT_MCHID: 'mch',
        WECHAT_API_V3_KEY: '0123456789abcdef0123456789abcdef',
        S3_ACCESS_KEY: 'real-ak',
        S3_SECRET_KEY: 'real-sk',
      }),
    ).toThrow(/演示登录/);
  });
});
