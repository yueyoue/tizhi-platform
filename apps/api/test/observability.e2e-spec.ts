import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

/**
 * 可观测（T5.6 验收）：人为抛错可在上报端查到。
 *
 * 用唯一 x-request-id 触发非生产 fault 端点 → 全局过滤器上报 5xx →
 * 管理员在 /v1/admin/observability/errors 按 requestId 查到该事件。
 * 同时校验运行时指标快照、权限（401/403）与 4xx 不上报。
 */
const ADMIN_PHONE = '13955550601';
const OPS_PHONE = '13955550602';
const PHONES = [ADMIN_PHONE, OPS_PHONE];
const DEVICE = 'device-e2e-t56';

describe('可观测（T5.6 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let admin: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };
  const requestId = `obs-e2e-${Date.now()}`;

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    admin = await login(ADMIN_PHONE);
    ops = await login(OPS_PHONE);
    await prisma.adminAssignment.createMany({
      data: [
        { userId: admin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
        // platform_ops 无 system:read：可观测查询仅管理员可见（§6.2 系统域）
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
      ],
    });
  });

  afterAll(async () => {
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
  });

  async function insertCode(phone: string): Promise<string> {
    const code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
    await prisma.smsCode.create({
      data: { phone, code, expiresAt: new Date(Date.now() + 300_000) },
    });
    return code;
  }

  async function login(phone: string): Promise<{ userId: string; accessToken: string }> {
    const code = await insertCode(phone);
    const res = await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone, code, deviceId: DEVICE })
      .expect(200);
    createdUserIds.push(res.body.userId);
    return { userId: res.body.userId, accessToken: res.body.accessToken };
  }

  function as(token: string) {
    return { authorization: `Bearer ${token}` };
  }

  it('人为抛错：requestId 透传回响应头，响应仍是统一错误体', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/system/fault')
      .set('x-request-id', requestId)
      .expect(500);

    expect(res.headers['x-request-id']).toBe(requestId);
    expect(res.body).toEqual({ code: 'INTERNAL_ERROR', message: '服务器内部错误' });
  });

  it('上报端按 requestId 查到该错误，且不含内部异常 message', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/observability/errors')
      .query({ requestId })
      .set(as(admin.accessToken))
      .expect(200);

    expect(res.body.total).toBe(1);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({
      requestId,
      method: 'GET',
      path: '/v1/system/fault',
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      errorType: 'Error',
      message: '服务器内部错误',
      client: 'android',
    });
    expect(JSON.stringify(res.body)).not.toContain('人为抛错');
    expect(res.body.items[0].id).toEqual(expect.any(String));
    expect(res.body.items[0].timestamp).toEqual(expect.any(String));
  });

  it('4xx 不污染上报端', async () => {
    const missId = `obs-e2e-miss-${Date.now()}`;
    await request(app.getHttpServer())
      .get('/v1/system/fault-not-exist')
      .set('x-request-id', missId)
      .expect(404);

    const res = await request(app.getHttpServer())
      .get('/v1/admin/observability/errors')
      .query({ requestId: missId })
      .set(as(admin.accessToken))
      .expect(200);
    expect(res.body.total).toBe(0);
  });

  it('运行时指标快照含请求量、5xx 与延迟', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/observability/metrics')
      .set(as(admin.accessToken))
      .expect(200);

    expect(res.body).toMatchObject({
      generatedAt: expect.any(String),
      total: expect.any(Number),
      statusClasses: expect.objectContaining({ serverError: expect.any(Number) }),
      errorRate: expect.any(Number),
      avgLatencyMs: expect.any(Number),
      p95LatencyMs: expect.any(Number),
      topPaths: expect.any(Array),
    });
    // 前面的 fault 与查询请求已被记录（用 >= 容忍 finish 事件的异步时序）
    expect(res.body.total).toBeGreaterThanOrEqual(2);
    expect(res.body.statusClasses.serverError).toBeGreaterThanOrEqual(1);
    expect(res.body.errorRate).toBeGreaterThan(0);
  });

  it('权限：未登录 401，运营 403', async () => {
    await request(app.getHttpServer()).get('/v1/admin/observability/errors').expect(401);

    await request(app.getHttpServer())
      .get('/v1/admin/observability/errors')
      .set(as(ops.accessToken))
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/admin/observability/metrics')
      .set(as(ops.accessToken))
      .expect(403);
  });

  it('错误查询参数非法时 400', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/observability/errors')
      .query({ limit: '999' })
      .set(as(admin.accessToken))
      .expect(400);
  });
});
