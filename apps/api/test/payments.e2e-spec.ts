import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const USER_A_PHONE = '13988883501';
const USER_B_PHONE = '13988883502';
const PHONES = [USER_A_PHONE, USER_B_PHONE];
const DEVICE = 'device-e2e-t35';
const PREFIX = 'T35E2E';

/**
 * 支付适配层（T3.5 验收）。
 *
 * 硬验收：三态可测（pending/succeeded/failed）；JSAPI 分支缺 openId 报错。
 * 另覆盖：金额只取订单（S1，客户端金额被忽略）、同一订单 pending 支付单幂等、
 * 成功推进订单已支付、失败保留待支付可重试、已支付订单不可再发起、越权 403 + denied 审计。
 */
describe('支付适配层（T3.5 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let userA: { userId: string; accessToken: string };
  let userB: { userId: string; accessToken: string };

  let order1Id = '';
  let order2Id = '';
  let order3Id = '';
  let payment1Id = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    userA = await login(USER_A_PHONE);
    userB = await login(USER_B_PHONE);

    const suffix = `${Date.now()}`;
    const order1 = await prisma.order.create({
      data: {
        orderNo: `T35-${suffix}-1`,
        userId: userA.userId,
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
        orderNo: `T35-${suffix}-2`,
        userId: userA.userId,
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
        orderNo: `T35-${suffix}-3`,
        userId: userA.userId,
        status: 'pending_payment',
        totalAmountCents: 3900,
        receiverName: '张三',
        receiverPhone: '13900000001',
        receiverAddress: '浙江省杭州市西湖区文三路 1 号',
      },
    });
    order3Id = order3.id;
  });

  afterAll(async () => {
    await prisma.payment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.order.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('未登录 401', async () => {
    await request(app.getHttpServer()).post('/v1/payments').send({ orderId: order1Id }).expect(401);
    await request(app.getHttpServer()).get('/v1/payments/any').expect(401);
  });

  it('发起支付：金额只取订单（客户端金额被忽略，S1），返回调起参数', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/payments')
      .set(as(userA.accessToken))
      .send({ orderId: order1Id, tradeType: 'APP', amountCents: 1, price: 0.01 })
      .expect(201);

    payment1Id = created.body.id;
    expect(created.body.paymentNo).toMatch(/^PAY\d{18}$/);
    expect(created.body.orderNo).toContain(PREFIX.slice(0, 3));
    expect(created.body.channel).toBe('mock');
    expect(created.body.tradeType).toBe('APP');
    expect(created.body.amountCents).toBe(7800);
    expect(created.body.status).toBe('pending');
    expect(created.body.providerTradeNo).toBe(`MOCK-${created.body.paymentNo}`);
    expect(created.body.payParams.prepayId).toContain(created.body.paymentNo);

    const again = await request(app.getHttpServer())
      .post('/v1/payments')
      .set(as(userA.accessToken))
      .send({ orderId: order1Id })
      .expect(201);
    expect(again.body.id).toBe(payment1Id);
  });

  it('JSAPI 分支缺 openId 报错（硬验收），带 openId 可正常发起', async () => {
    const missing = await request(app.getHttpServer())
      .post('/v1/payments')
      .set(as(userA.accessToken))
      .send({ orderId: order2Id, tradeType: 'JSAPI' })
      .expect(400);
    expect(String(missing.body.message)).toContain('openId');

    const created = await request(app.getHttpServer())
      .post('/v1/payments')
      .set(as(userA.accessToken))
      .send({ orderId: order2Id, tradeType: 'JSAPI', openId: 'openid-e2e-t35' })
      .expect(201);
    expect(created.body.tradeType).toBe('JSAPI');
    expect(created.body.payParams.openId).toBe('openid-e2e-t35');
  });

  it('三态：成功推进订单已支付，重复成功被拒，已支付订单不可再发起', async () => {
    const paid = await request(app.getHttpServer())
      .post(`/v1/payments/${payment1Id}/mock-result`)
      .set(as(userA.accessToken))
      .send({ result: 'success' })
      .expect(200);
    expect(paid.body.status).toBe('succeeded');
    expect(paid.body.paidAt).not.toBeNull();

    const order = await prisma.order.findUnique({ where: { id: order1Id } });
    expect(order?.status).toBe('paid');
    expect(order?.paidAt).not.toBeNull();

    await request(app.getHttpServer())
      .post(`/v1/payments/${payment1Id}/mock-result`)
      .set(as(userA.accessToken))
      .send({ result: 'success' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/v1/payments')
      .set(as(userA.accessToken))
      .send({ orderId: order1Id })
      .expect(409);
  });

  it('三态：失败保留待支付，可重新发起新支付单', async () => {
    const failed = await request(app.getHttpServer())
      .post('/v1/payments')
      .set(as(userA.accessToken))
      .send({ orderId: order3Id })
      .expect(201);

    const result = await request(app.getHttpServer())
      .post(`/v1/payments/${failed.body.id}/mock-result`)
      .set(as(userA.accessToken))
      .send({ result: 'fail', reason: '余额不足' })
      .expect(200);
    expect(result.body.status).toBe('failed');
    expect(result.body.failReason).toBe('余额不足');

    const order = await prisma.order.findUnique({ where: { id: order3Id } });
    expect(order?.status).toBe('pending_payment');

    const retry = await request(app.getHttpServer())
      .post('/v1/payments')
      .set(as(userA.accessToken))
      .send({ orderId: order3Id })
      .expect(201);
    expect(retry.body.id).not.toBe(failed.body.id);
    expect(retry.body.status).toBe('pending');
  });

  it('越权：他人订单发起支付 403、他人支付单查询 403，均写 denied 审计', async () => {
    await request(app.getHttpServer())
      .post('/v1/payments')
      .set(as(userB.accessToken))
      .send({ orderId: order3Id })
      .expect(403);

    await request(app.getHttpServer())
      .get(`/v1/payments/${payment1Id}`)
      .set(as(userB.accessToken))
      .expect(403);

    const denied = await prisma.auditLog.findMany({
      where: { actorId: userB.userId, resource: 'payment', result: 'denied' },
      select: { action: true },
    });
    const actions = new Set(denied.map((row) => row.action));
    expect(actions.has('payment.create')).toBe(true);
    expect(actions.has('payment.read')).toBe(true);
  });

  it('支付单详情：本人可查，带订单号', async () => {
    const detail = await request(app.getHttpServer())
      .get(`/v1/payments/${payment1Id}`)
      .set(as(userA.accessToken))
      .expect(200);
    expect(detail.body.id).toBe(payment1Id);
    expect(detail.body.orderNo).toContain('T35-');
    expect(detail.body.amountCents).toBe(7800);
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
