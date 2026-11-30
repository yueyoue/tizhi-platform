import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const OPS_PHONE = '13988883601';
const FINANCE_PHONE = '13988883602';
const USER_PHONE = '13988883603';
const PHONES = [OPS_PHONE, FINANCE_PHONE, USER_PHONE];
const DEVICE = 'device-e2e-t36';
const PAYMENT_NOS = ['T36PAY0001', 'T36PAY0002', 'T36PAY0003'];

/**
 * 支付回调与对账（T3.6 验收）。
 *
 * 硬验收：重复回调不重复改状态（支付单、订单、paidAt 均不变，仅追加 duplicate 日志）。
 * 另覆盖：失败回调、金额不一致拒绝、未知支付单 404、mock 模式拒绝微信回调、对账权限与 mock 跳过。
 */
describe('支付回调与对账（T3.6 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let ops: { userId: string; accessToken: string };
  let finance: { userId: string; accessToken: string };
  let user: { userId: string; accessToken: string };

  let order1Id = '';
  let order2Id = '';
  let order3Id = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    ops = await login(OPS_PHONE);
    finance = await login(FINANCE_PHONE);
    user = await login(USER_PHONE);

    await prisma.adminAssignment.createMany({
      data: [
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
        { userId: finance.userId, role: 'platform_finance', grantedBy: 'bootstrap' },
      ],
    });

    const suffix = `${Date.now()}`;
    const order1 = await prisma.order.create({
      data: {
        orderNo: `T36-${suffix}-1`,
        userId: user.userId,
        status: 'pending_payment',
        totalAmountCents: 7800,
        receiverName: '张三',
        receiverPhone: '13900000001',
        receiverAddress: '浙江省杭州市西湖区文三路 1 号',
      },
    });
    order1Id = order1.id;
    const order2 = await prisma.order.create({
      data: {
        orderNo: `T36-${suffix}-2`,
        userId: user.userId,
        status: 'pending_payment',
        totalAmountCents: 5000,
        receiverName: '张三',
        receiverPhone: '13900000001',
        receiverAddress: '浙江省杭州市西湖区文三路 1 号',
      },
    });
    order2Id = order2.id;
    const order3 = await prisma.order.create({
      data: {
        orderNo: `T36-${suffix}-3`,
        userId: user.userId,
        status: 'pending_payment',
        totalAmountCents: 3900,
        receiverName: '张三',
        receiverPhone: '13900000001',
        receiverAddress: '浙江省杭州市西湖区文三路 1 号',
      },
    });
    order3Id = order3.id;

    await prisma.payment.createMany({
      data: [
        {
          paymentNo: PAYMENT_NOS[0],
          orderId: order1Id,
          userId: user.userId,
          channel: 'mock',
          tradeType: 'APP',
          amountCents: 7800,
          status: 'pending',
        },
        {
          paymentNo: PAYMENT_NOS[1],
          orderId: order2Id,
          userId: user.userId,
          channel: 'mock',
          tradeType: 'APP',
          amountCents: 5000,
          status: 'pending',
        },
        {
          paymentNo: PAYMENT_NOS[2],
          orderId: order3Id,
          userId: user.userId,
          channel: 'mock',
          tradeType: 'APP',
          amountCents: 3900,
          status: 'pending',
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.paymentCallbackLog.deleteMany({
      where: { paymentNo: { in: [...PAYMENT_NOS, 'T36PAY9999'] } },
    });
    await prisma.payment.deleteMany({ where: { paymentNo: { in: PAYMENT_NOS } } });
    await prisma.order.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('回调不需要登录态（公开路由）', async () => {
    await request(app.getHttpServer())
      .post('/v1/payments/callback/mock')
      .send({ paymentNo: 'T36PAY9999', result: 'success' })
      .expect(404);
  });

  it('重复回调不重复改状态（硬验收）：状态与 paidAt 不变，第二次只记 duplicate', async () => {
    const first = await request(app.getHttpServer())
      .post('/v1/payments/callback/mock')
      .send({ paymentNo: PAYMENT_NOS[0], result: 'success', transactionId: 'TX-T36-1' })
      .expect(200);
    expect(first.body.code).toBe('SUCCESS');

    const paidPayment = await prisma.payment.findUnique({ where: { paymentNo: PAYMENT_NOS[0] } });
    expect(paidPayment?.status).toBe('succeeded');
    expect(paidPayment?.paidAt).not.toBeNull();
    expect(paidPayment?.providerTradeNo).toBe('TX-T36-1');

    const paidOrder = await prisma.order.findUnique({ where: { id: order1Id } });
    expect(paidOrder?.status).toBe('paid');
    const firstPaidAt = paidOrder?.paidAt?.toISOString();

    const second = await request(app.getHttpServer())
      .post('/v1/payments/callback/mock')
      .send({ paymentNo: PAYMENT_NOS[0], result: 'success', transactionId: 'TX-T36-1' })
      .expect(200);
    expect(second.body.code).toBe('SUCCESS');

    const againPayment = await prisma.payment.findUnique({ where: { paymentNo: PAYMENT_NOS[0] } });
    const againOrder = await prisma.order.findUnique({ where: { id: order1Id } });
    expect(againPayment?.status).toBe('succeeded');
    expect(againPayment?.paidAt?.toISOString()).toBe(paidPayment?.paidAt?.toISOString());
    expect(againOrder?.paidAt?.toISOString()).toBe(firstPaidAt);

    const logs = await prisma.paymentCallbackLog.findMany({
      where: { paymentNo: PAYMENT_NOS[0] },
      orderBy: { createdAt: 'asc' },
      select: { result: true },
    });
    expect(logs.map((row) => row.result).sort()).toEqual(['applied', 'duplicate']);
  });

  it('失败回调：支付单失败、订单保留待支付；重复失败只记 duplicate', async () => {
    await request(app.getHttpServer())
      .post('/v1/payments/callback/mock')
      .send({ paymentNo: PAYMENT_NOS[1], result: 'fail', reason: '余额不足' })
      .expect(200);

    const failed = await prisma.payment.findUnique({ where: { paymentNo: PAYMENT_NOS[1] } });
    expect(failed?.status).toBe('failed');
    expect(failed?.failReason).toBe('余额不足');
    const order = await prisma.order.findUnique({ where: { id: order2Id } });
    expect(order?.status).toBe('pending_payment');

    await request(app.getHttpServer())
      .post('/v1/payments/callback/mock')
      .send({ paymentNo: PAYMENT_NOS[1], result: 'fail', reason: '余额不足' })
      .expect(200);

    const logs = await prisma.paymentCallbackLog.findMany({
      where: { paymentNo: PAYMENT_NOS[1] },
      orderBy: { createdAt: 'asc' },
      select: { result: true },
    });
    expect(logs.map((row) => row.result).sort()).toEqual(['applied', 'duplicate']);
  });

  it('金额不一致：拒绝且留 rejected 日志，支付单状态不变', async () => {
    await request(app.getHttpServer())
      .post('/v1/payments/callback/mock')
      .send({ paymentNo: PAYMENT_NOS[2], result: 'success', amountCents: 1 })
      .expect(400);

    const payment = await prisma.payment.findUnique({ where: { paymentNo: PAYMENT_NOS[2] } });
    expect(payment?.status).toBe('pending');

    const log = await prisma.paymentCallbackLog.findFirst({
      where: { paymentNo: PAYMENT_NOS[2], result: 'rejected' },
      orderBy: { createdAt: 'desc' },
    });
    expect(log).not.toBeNull();
    expect(log?.reason).toContain('金额');
  });

  it('未知支付单 404，并留 rejected 日志', async () => {
    await request(app.getHttpServer())
      .post('/v1/payments/callback/mock')
      .send({ paymentNo: 'T36PAY9999', result: 'success' })
      .expect(404);
    const log = await prisma.paymentCallbackLog.findFirst({
      where: { paymentNo: 'T36PAY9999', result: 'rejected' },
    });
    expect(log).not.toBeNull();
  });

  it('mock 模式下拒绝微信回调（真实通道未启用）', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/payments/callback/wechat')
      .set('wechatpay-signature', 'fake')
      .set('wechatpay-timestamp', '1')
      .set('wechatpay-nonce', 'x')
      .send({ event_type: 'TRANSACTION.SUCCESS' })
      .expect(400);
    expect(String(res.body.message)).toContain('mock');
  });

  it('对账：未登录 401、运营无 finance:read 403、财务可持续跑且 mock 明确跳过', async () => {
    await request(app.getHttpServer()).post('/v1/admin/payments/reconcile').send({}).expect(401);

    await request(app.getHttpServer())
      .post('/v1/admin/payments/reconcile')
      .set(as(ops.accessToken))
      .send({})
      .expect(403);

    const res = await request(app.getHttpServer())
      .post('/v1/admin/payments/reconcile')
      .set(as(finance.accessToken))
      .send({})
      .expect(200);
    expect(res.body.channel).toBe('mock');
    expect(res.body.skipped).toBe(true);
    expect(String(res.body.reason)).toContain('Mock');
    expect(res.body.localSucceeded).toBeGreaterThanOrEqual(1);

    const audit = await prisma.auditLog.findFirst({
      where: { actorId: finance.userId, action: 'payment.reconcile', result: 'success' },
    });
    expect(audit).not.toBeNull();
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
});
