import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const ADMIN_PHONE = '13988882001';
const OPS_PHONE = '13988882002';
const CS_PHONE = '13988882003';
const REVIEWER_PHONE = '13988882004';
const PLAIN_PHONE = '13988882005';
const PHONES = [ADMIN_PHONE, OPS_PHONE, CS_PHONE, REVIEWER_PHONE, PLAIN_PHONE];
const DEVICE = 'device-e2e-t212';

/** 后台评测管理（T2.12）：快照检索 / 明细 / 权限 / 脱敏 / 读审计 / 短语下拉 */
describe('后台评测管理（T2.12 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let admin: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };
  let cs: { userId: string; accessToken: string };
  let reviewer: { userId: string; accessToken: string };
  let plain: { userId: string; accessToken: string };
  let snapshotId = '';
  let sessionId = '';
  let subjectUserId = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    admin = await login(ADMIN_PHONE);
    ops = await login(OPS_PHONE);
    cs = await login(CS_PHONE);
    reviewer = await login(REVIEWER_PHONE);
    plain = await login(PLAIN_PHONE);

    await prisma.adminAssignment.create({
      data: { userId: admin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
    });
    await prisma.adminAssignment.create({
      data: { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
    });
    await prisma.adminAssignment.create({
      data: { userId: cs.userId, role: 'platform_cs', grantedBy: 'bootstrap' },
    });
    await prisma.adminAssignment.create({
      data: { userId: reviewer.userId, role: 'compliance_reviewer', grantedBy: 'bootstrap' },
    });

    await grantHealth(plain.accessToken);
    subjectUserId = plain.userId;
    const created = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(plain.accessToken))
      .expect(201);
    sessionId = created.body.id as string;
    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(plain.accessToken))
      .send({ answers: Array.from({ length: 27 }, (_, index) => ({ seq: index + 1, value: 3 })) })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/submit`)
      .set(as(plain.accessToken))
      .expect(200);
    const report = await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/report`)
      .set(as(plain.accessToken))
      .expect(200);
    snapshotId = report.body.id as string;
  });

  afterAll(async () => {
    await prisma.reportSnapshot.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.assessmentSession.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.consentRecord.deleteMany({ where: { userId: { in: createdUserIds } } });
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

  async function grantHealth(accessToken: string): Promise<void> {
    await request(app.getHttpServer())
      .post('/v1/consents/grant')
      .set(as(accessToken))
      .send({ items: [{ code: 'health_data', version: '1.0.0' }] })
      .expect(200);
  }

  function as(token: string) {
    return { authorization: `Bearer ${token}` };
  }

  function getReports(query: string, token: string) {
    return request(app.getHttpServer()).get(`/v1/admin/reports${query}`).set(as(token));
  }

  it('运营按 userId / sessionId 检索：列表不含 HTML、手机号脱敏、写读审计', async () => {
    const res = await getReports(`?userId=${subjectUserId}`, ops.accessToken).expect(200);
    expect(res.body.total).toBe(1);
    const item = res.body.items[0] as Record<string, unknown>;
    expect(item.userId).toBe(subjectUserId);
    expect(item.assessmentSessionId).toBe(sessionId);
    expect(String(item.userPhoneMasked)).toMatch(/^1\d{2}\*{4}\d{4}$/);
    expect(item).not.toHaveProperty('html');
    expect(JSON.stringify(res.body)).not.toMatch(/13988882005/);

    const bySession = await getReports(`?sessionId=${sessionId}`, ops.accessToken).expect(200);
    expect(bySession.body.total).toBe(1);

    const audit = await prisma.auditLog.findFirst({
      where: { actorId: ops.userId, action: 'report.snapshot.list', result: 'success' },
      orderBy: { createdAt: 'desc' },
    });
    expect(audit).not.toBeNull();
  });

  it('时间窗过滤：未来 from / 过去 to 均为 0 条', async () => {
    const future = await getReports(
      `?userId=${subjectUserId}&from=2030-01-01T00:00:00Z`,
      ops.accessToken,
    ).expect(200);
    expect(future.body.total).toBe(0);

    const past = await getReports(
      `?userId=${subjectUserId}&to=2020-01-01T00:00:00Z`,
      ops.accessToken,
    ).expect(200);
    expect(past.body.total).toBe(0);
  });

  it('客服可查明细：HTML 含结论四分法与「我的作答」，并写读审计', async () => {
    const detail = await request(app.getHttpServer())
      .get(`/v1/admin/reports/${snapshotId}`)
      .set(as(cs.accessToken))
      .expect(200);
    expect(detail.body.assessmentSessionId).toBe(sessionId);
    expect(String(detail.body.html)).toContain('体质倾向：');
    expect(String(detail.body.html)).toContain('我的作答');
    expect(String(detail.body.userPhoneMasked)).toMatch(/^1\d{2}\*{4}\d{4}$/);

    const audit = await prisma.auditLog.findFirst({
      where: { actorId: cs.userId, action: 'report.snapshot.read', resourceId: snapshotId },
    });
    expect(audit).not.toBeNull();
  });

  it('短语库下拉：系统管理员可读，运营无权（system:read）', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/scale/phrases')
      .set(as(admin.accessToken))
      .expect(200);
    const items = res.body.items as Array<{ code: string; text: string }>;
    expect(items.length).toBeGreaterThan(0);
    expect(items[0].code).toBeTruthy();
    expect(items[0].text).toBeTruthy();

    await request(app.getHttpServer())
      .get('/v1/admin/scale/phrases')
      .set(as(ops.accessToken))
      .expect(403);
  });

  it('权限：合规审核（无 health:read）与普通用户均 403，未登录 401', async () => {
    await getReports('', reviewer.accessToken).expect(403);
    await request(app.getHttpServer())
      .get(`/v1/admin/reports/${snapshotId}`)
      .set(as(reviewer.accessToken))
      .expect(403);
    await getReports('', plain.accessToken).expect(403);
    await request(app.getHttpServer()).get('/v1/admin/reports').expect(401);
  });

  it('参数校验：limit=0 / 非法时间 → 400', async () => {
    await getReports('?limit=0', ops.accessToken).expect(400);
    await getReports('?from=not-a-time', ops.accessToken).expect(400);
  });
});
