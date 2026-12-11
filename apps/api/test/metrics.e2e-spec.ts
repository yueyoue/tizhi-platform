import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

/**
 * 后台数据报表（T5.5 验收）：口径与实际数据一致（受控样本校验）。
 *
 * 所有样本打上专属时间窗 2026-01（远离其他 e2e 的 now），避免并行串扰；
 * 查询 same 窗口，断言 GMV / 订单 / 评测完成率 / 报告完成率 / 漏斗逐级一致。
 */
const ADMIN_PHONE = '13955550001';
const OPS_PHONE = '13955550002';
const PLAIN_PHONE = '13955550003';
const PHONES = [ADMIN_PHONE, OPS_PHONE, PLAIN_PHONE];
const DEVICE = 'device-e2e-t55';
const WINDOW_FROM = '2026-01-01';
const WINDOW_TO = '2026-01-31';
const STAMP = new Date('2026-01-15T10:00:00.000Z');

describe('后台数据报表（T5.5 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let admin: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };
  let plain: { userId: string; accessToken: string };

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    admin = await login(ADMIN_PHONE);
    ops = await login(OPS_PHONE);
    plain = await login(PLAIN_PHONE);

    await prisma.adminAssignment.createMany({
      data: [
        { userId: admin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
        // platform_ops 无 system:read：报表仅管理员可见（§6.2 资金/系统域）
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
      ],
    });

    await seedFacts();
  });

  afterAll(async () => {
    await prisma.trackingEvent.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.order.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.reportSnapshot.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.assessmentSession.deleteMany({ where: { userId: { in: createdUserIds } } });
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

  /** 造受控样本：5 笔订单 / 3 个评测会话 / 2 份报告 / 10 浏览 + 3 下单事件 */
  async function seedFacts(): Promise<void> {
    const scale = await prisma.scaleVersion.findFirst({ where: { status: 'published' } });
    if (!scale) {
      throw new Error('测试前置失败：缺少已发布量表版本（需先 db:seed）');
    }

    const orders = [
      { status: 'paid', total: 7800, refunded: 0, paidAt: STAMP },
      { status: 'completed', total: 5000, refunded: 1200, paidAt: STAMP },
      { status: 'refunded', total: 3900, refunded: 3900, paidAt: STAMP },
      { status: 'pending_payment', total: 2000, refunded: 0, paidAt: null },
      { status: 'cancelled', total: 1000, refunded: 0, paidAt: null },
    ] as const;
    for (const [index, order] of orders.entries()) {
      await prisma.order.create({
        data: {
          orderNo: `T55-${Date.now()}-${index}`,
          userId: plain.userId,
          status: order.status,
          totalAmountCents: order.total,
          refundedAmountCents: order.refunded,
          paidAt: order.paidAt,
          receiverName: '测试',
          receiverPhone: '13800000000',
          receiverAddress: '测试地址',
          createdAt: STAMP,
        },
      });
    }

    const submitted: string[] = [];
    for (const status of ['submitted', 'submitted', 'in_progress'] as const) {
      const session = await prisma.assessmentSession.create({
        data: {
          userId: plain.userId,
          versionId: scale.id,
          status,
          createdAt: STAMP,
        },
      });
      if (status === 'submitted') {
        submitted.push(session.id);
      }
    }
    // 仅一个 submitted 会话有报告：报告完成率 1/2；
    // 同会话再造一份不同模板版本的快照，验证报告数按会话去重（不因多版本虚高）
    for (const [index, templateVersion] of ['1', '2'].entries()) {
      await prisma.reportSnapshot.create({
        data: {
          userId: plain.userId,
          assessmentSessionId: submitted[0],
          scaleVersion: scale.version,
          mappingVersion: 'test',
          adviceVersion: 'test',
          templateVersion,
          conclusion: { seq: index },
          html: '<p>test</p>',
          generatedAt: STAMP,
          createdAt: STAMP,
        },
      });
    }

    await prisma.trackingEvent.createMany({
      data: [
        ...Array.from({ length: 10 }, () => ({
          userId: plain.userId,
          clientType: 'web',
          eventType: 'view' as const,
          targetType: 'product',
          targetId: 'p1',
          createdAt: STAMP,
        })),
        ...Array.from({ length: 3 }, () => ({
          userId: plain.userId,
          clientType: 'web',
          eventType: 'order' as const,
          targetType: 'product',
          targetId: 'p1',
          createdAt: STAMP,
        })),
      ],
    });
  }

  it('未登录访问报表 → 401', async () => {
    await request(app.getHttpServer()).get('/v1/admin/metrics/overview').expect(401);
  });

  it('非管理员（含 platform_ops）访问报表 → 403', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/metrics/overview')
      .set(as(ops.accessToken))
      .expect(403);
    await request(app.getHttpServer())
      .get('/v1/admin/metrics/overview')
      .set(as(plain.accessToken))
      .expect(403);
  });

  it('管理员：GMV/订单/完成率/漏斗口径与受控样本一致', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/metrics/overview')
      .query({ from: WINDOW_FROM, to: WINDOW_TO })
      .set(as(admin.accessToken))
      .expect(200);

    const body = res.body;
    expect(body.from).toBe(`${WINDOW_FROM}T00:00:00.000Z`);
    expect(body.to).toBe(`${WINDOW_TO}T23:59:59.999Z`);

    // GMV = paid 7800 + completed (5000-1200=3800) + refunded 0 = 11600
    expect(body.gmvCents).toBe(11600);
    expect(body.orderCount).toBe(5);
    expect(body.paidOrderCount).toBe(3);
    expect(body.ordersByStatus.paid).toBe(1);
    expect(body.ordersByStatus.cancelled).toBe(1);

    expect(body.assessmentSessions).toBe(3);
    expect(body.submittedSessions).toBe(2);
    expect(body.assessmentCompletionRate).toBe(0.6667);
    expect(body.reportCompletionRate).toBe(0.5);

    expect(body.funnel.map((step: { step: string }) => step.step)).toEqual([
      'view',
      'order',
      'paid',
    ]);
    expect(body.funnel[0]).toMatchObject({ count: 10, conversionRate: 1 });
    // 下单取 max(埋点 3, 订单事实 5) = 5；支付 3
    expect(body.funnel[1]).toMatchObject({ count: 5, conversionRate: 0.5 });
    expect(body.funnel[2]).toMatchObject({ count: 3, conversionRate: 0.3 });
  });

  it('窗口外不统计；空窗口返回全 0', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/metrics/overview')
      .query({ from: '2020-01-01', to: '2020-01-31' })
      .set(as(admin.accessToken))
      .expect(200);
    expect(res.body.gmvCents).toBe(0);
    expect(res.body.orderCount).toBe(0);
    expect(res.body.assessmentCompletionRate).toBe(0);
    expect(res.body.funnel[0].conversionRate).toBe(1);
  });

  it('非法查询参数 → 400（from 晚于 to / 非日期）', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/metrics/overview')
      .query({ from: WINDOW_TO, to: WINDOW_FROM })
      .set(as(admin.accessToken))
      .expect(400);
    await request(app.getHttpServer())
      .get('/v1/admin/metrics/overview')
      .query({ from: 'not-a-date' })
      .set(as(admin.accessToken))
      .expect(400);
  });

  it('成功读取写审计（metrics.read / system / success）', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/metrics/overview')
      .query({ from: WINDOW_FROM, to: WINDOW_TO })
      .set(as(admin.accessToken))
      .expect(200);
    const log = await prisma.auditLog.findFirst({
      where: { actorId: admin.userId, action: 'metrics.read', result: 'success' },
      orderBy: { createdAt: 'desc' },
    });
    expect(log).not.toBeNull();
    expect(log?.resource).toBe('system');
    expect(log?.path).toContain('/v1/admin/metrics/overview');
  });
});
