import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';
import { AccountService, COOLING_OFF_DAYS } from '../src/modules/account/account.service';

const PHONE = '13944440001';
const PHONE2 = '13944440002';
const DEVICE = 'device-e2e-t14';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

describe('用户权利（T1.4 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
  });

  afterAll(async () => {
    const identities = await prisma.identity.findMany({
      where: { externalId: { in: [PHONE, PHONE2] } },
      select: { userId: true },
    });
    const userIds = [...new Set([...identities.map((i) => i.userId), ...createdUserIds])];
    await prisma.deletionRequest.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.consentRecord.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: [PHONE, PHONE2] } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: [PHONE, PHONE2] } } });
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

  /** 原始登录请求（用于断言被拒绝的情况） */
  function loginRequest(phone: string, code: string) {
    return request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone, code, deviceId: DEVICE });
  }

  async function login(phone: string): Promise<{
    userId: string;
    accessToken: string;
    refreshToken: string;
  }> {
    const code = await insertCode(phone);
    const res = await loginRequest(phone, code).expect(200);
    createdUserIds.push(res.body.userId);
    return res.body;
  }

  it('未登录访问导出/注销接口 → 401', async () => {
    await request(app.getHttpServer()).get('/v1/account/export').expect(401);
    await request(app.getHttpServer()).get('/v1/account/deletion').expect(401);
    await request(app.getHttpServer()).post('/v1/account/deletion').expect(401);
  });

  it('导出本人全量数据：含身份与同意记录，且不含任何令牌哈希', async () => {
    const { userId, accessToken, refreshToken } = await login(PHONE);
    await request(app.getHttpServer())
      .post('/v1/consents/grant')
      .set('authorization', `Bearer ${accessToken}`)
      .send({ items: [{ code: 'privacy_policy', version: '1.0.0' }] })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/v1/account/export')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.exportedAt).toBeTruthy();
    expect(res.body.sections.profile.id).toBe(userId);
    expect(res.body.sections.identities).toEqual([
      expect.objectContaining({ provider: 'phone', externalId: '139****0001' }),
    ]);
    expect(res.body.sections.consents).toEqual([
      expect.objectContaining({ code: 'privacy_policy', version: '1.0.0' }),
    ]);
    expect(res.body.sections.sessions[0]).toEqual(expect.objectContaining({ deviceId: DEVICE }));

    const raw = JSON.stringify(res.body);
    expect(raw).not.toContain('refreshTokenHash');
    expect(raw).not.toContain(refreshToken);
    // T1.6 验收：任何响应都不含明文手机号（导出走脱敏）
    expect(raw).not.toContain(PHONE);
    expect(raw).not.toMatch(/1[3-9]\d{9}/);
  });

  it('申请注销 → pending 且冷却期为 7 天；重复申请 409', async () => {
    const { accessToken } = await login(PHONE2);

    const res = await request(app.getHttpServer())
      .post('/v1/account/deletion')
      .set('authorization', `Bearer ${accessToken}`)
      .send({ reason: '不再使用' })
      .expect(200);

    expect(res.body.status).toBe('pending');
    expect(res.body.reason).toBe('不再使用');
    const span = Date.parse(res.body.coolingOffUntil) - Date.parse(res.body.requestedAt);
    expect(Math.round(span / MS_PER_DAY)).toBe(COOLING_OFF_DAYS);

    const again = await request(app.getHttpServer())
      .post('/v1/account/deletion')
      .set('authorization', `Bearer ${accessToken}`)
      .send({})
      .expect(409);
    expect(again.body.code).toBe('CONFLICT');
  });

  it('注销后账号不可登录（403）；撤回后恢复登录', async () => {
    // PHONE2 此时处于 pending 状态（上一用例）
    const denied = await loginRequest(PHONE2, await insertCode(PHONE2)).expect(403);
    expect(denied.body.code).toBe('FORBIDDEN');
    expect(String(denied.body.message)).toContain('注销');

    const code = await insertCode(PHONE2);
    const cancelled = await request(app.getHttpServer())
      .post('/v1/account/deletion/cancel')
      .send({ phone: PHONE2, code })
      .expect(200);
    expect(cancelled.body.ok).toBe(true);

    await login(PHONE2);
  });

  it('撤回注销：验证码错误 401；无待处理申请 404', async () => {
    await request(app.getHttpServer())
      .post('/v1/account/deletion/cancel')
      .send({ phone: PHONE2, code: '000000' })
      .expect(401);

    const code = await insertCode(PHONE2);
    await request(app.getHttpServer())
      .post('/v1/account/deletion/cancel')
      .send({ phone: PHONE2, code })
      .expect(404);
  });

  it('冷却期到期后清理：身份/会话/同意删除，用户行保留 deletedAt，旧会话失效', async () => {
    const { userId, accessToken } = await login(PHONE);

    await request(app.getHttpServer())
      .post('/v1/account/deletion')
      .set('authorization', `Bearer ${accessToken}`)
      .send({})
      .expect(200);

    // 把冷却期推到过去，模拟到期（真实流程由定时任务按 7 天推进）
    await prisma.deletionRequest.updateMany({
      where: { userId, status: 'pending' },
      data: { coolingOffUntil: new Date(Date.now() - 1000) },
    });

    const purged = await app.get<AccountService>(AccountService).purgeDueDeletions();
    expect(purged.purged).toBeGreaterThanOrEqual(1);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    expect(user?.deletedAt).not.toBeNull();
    expect(await prisma.identity.count({ where: { userId } })).toBe(0);
    expect(await prisma.session.count({ where: { userId } })).toBe(0);
    expect(await prisma.consentRecord.count({ where: { userId } })).toBe(0);

    const request1 = await prisma.deletionRequest.findFirst({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
    });
    expect(request1?.status).toBe('completed');
    expect(request1?.completedAt).not.toBeNull();

    // 旧 access token 所属会话已删除 → 401
    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(401);
  });
});
