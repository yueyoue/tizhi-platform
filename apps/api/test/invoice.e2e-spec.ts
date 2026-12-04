import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const PHONE_A = '13988883901';
const PHONE_B = '13988883902';
const PHONES = [PHONE_A, PHONE_B];
const DEVICE = 'device-e2e-t39';
const PREFIX = 'T39E2E';

/** 电子发票（T3.9 验收）：一单一票幂等、金额服务端计算（S1）、本人隔离、状态流转与抬头校验。 */
describe('电子发票（T3.9 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let userA: { userId: string; accessToken: string };
  let userB: { userId: string; accessToken: string };
  let productId = '';
  let skuId = '';
  const orderIds: string[] = [];
  let orderPaidId = '';
  let orderPendingId = '';
  let orderRefundedId = '';
  let orderCompanyId = '';

  const payload = {
    titleType: 'personal',
    title: '张三',
    email: 'zhangsan@example.com',
    phone: '13900000009',
  };

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    userA = await login(PHONE_A);
    userB = await login(PHONE_B);

    const product = await prisma.product.create({
      data: { code: `${PREFIX}-P`, title: '赤小豆薏米茶', status: 'on_sale' },
    });
    productId = product.id;
    const sku = await prisma.productSku.create({
      data: { productId, spec: '250g/袋', priceCents: 3900, stock: 20 },
    });
    skuId = sku.id;

    const suffix = `${Date.now()}`;
    const receiver = {
      receiverName: '张三',
      receiverPhone: '13900000009',
      receiverAddress: '浙江省杭州市西湖区文三路 1 号',
    };
    const item = {
      productId,
      skuId,
      productTitle: '赤小豆薏米茶',
      spec: '250g/袋',
      unitPriceCents: 3900,
      quantity: 2,
      subtotalCents: 7800,
    };
    const paid = await prisma.order.create({
      data: {
        orderNo: `T39-${suffix}-1`,
        userId: userA.userId,
        status: 'paid',
        paidAt: new Date(),
        totalAmountCents: 7800,
        ...receiver,
        items: { create: [item] },
      },
    });
    orderPaidId = paid.id;
    orderIds.push(paid.id);

    const pending = await prisma.order.create({
      data: {
        orderNo: `T39-${suffix}-2`,
        userId: userA.userId,
        status: 'pending_payment',
        totalAmountCents: 3900,
        ...receiver,
        items: { create: [{ ...item, quantity: 1, subtotalCents: 3900 }] },
      },
    });
    orderPendingId = pending.id;
    orderIds.push(pending.id);

    const refunded = await prisma.order.create({
      data: {
        orderNo: `T39-${suffix}-3`,
        userId: userA.userId,
        status: 'refunded',
        paidAt: new Date(),
        totalAmountCents: 3900,
        refundedAmountCents: 3900,
        ...receiver,
        items: { create: [{ ...item, quantity: 1, subtotalCents: 3900 }] },
      },
    });
    orderRefundedId = refunded.id;
    orderIds.push(refunded.id);

    const company = await prisma.order.create({
      data: {
        orderNo: `T39-${suffix}-4`,
        userId: userA.userId,
        status: 'completed',
        paidAt: new Date(),
        completedAt: new Date(),
        totalAmountCents: 3900,
        ...receiver,
        items: { create: [{ ...item, quantity: 1, subtotalCents: 3900 }] },
      },
    });
    orderCompanyId = company.id;
    orderIds.push(company.id);
  });

  afterAll(async () => {
    await prisma.invoice.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await prisma.productSku.deleteMany({ where: { productId } });
    await prisma.product.deleteMany({ where: { id: productId } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('未登录申请/查询 401', async () => {
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderPaidId}/invoice`)
      .send(payload)
      .expect(401);
    await request(app.getHttpServer()).get(`/v1/orders/${orderPaidId}/invoice`).expect(401);
  });

  it('申请成功：状态 issued、Mock 回执、金额只取订单快照（S1）', async () => {
    const res = await request(app.getHttpServer())
      .post(`/v1/orders/${orderPaidId}/invoice`)
      .set(as(userA.accessToken))
      .send({ ...payload, amountCents: 1, priceCents: 1 })
      .expect(201);

    expect(res.body.status).toBe('issued');
    expect(res.body.provider).toBe('mock');
    expect(res.body.providerInvoiceNo).toMatch(/^MOCKINV-INV\d{18}$/);
    expect(res.body.amountCents).toBe(7800);
    expect(res.body.title).toBe('张三');
    expect(res.body.email).toBe(payload.email);

    const row = await prisma.invoice.findUnique({ where: { orderId: orderPaidId } });
    expect(row?.status).toBe('issued');
    expect(row?.amountCents).toBe(7800);
    expect(row?.issuedAt).toBeTruthy();

    const audit = await prisma.auditLog.findFirst({
      where: { actorId: userA.userId, action: 'invoice.apply', result: 'success' },
    });
    expect(audit?.resource).toBe('invoice');
  });

  it('重复申请幂等：同参数返回原票；不同抬头 409', async () => {
    const first = await request(app.getHttpServer())
      .get(`/v1/orders/${orderPaidId}/invoice`)
      .set(as(userA.accessToken))
      .expect(200);
    const again = await request(app.getHttpServer())
      .post(`/v1/orders/${orderPaidId}/invoice`)
      .set(as(userA.accessToken))
      .send({ ...payload, amountCents: 1 })
      .expect(201);
    expect(again.body.id).toBe(first.body.id);
    expect(again.body.invoiceNo).toBe(first.body.invoiceNo);
    expect(await prisma.invoice.count({ where: { orderId: orderPaidId } })).toBe(1);

    await request(app.getHttpServer())
      .post(`/v1/orders/${orderPaidId}/invoice`)
      .set(as(userA.accessToken))
      .send({ ...payload, title: '李四' })
      .expect(409);
  });

  it('状态可查；他人订单申请/查询 403 且写 denied 审计', async () => {
    const mine = await request(app.getHttpServer())
      .get(`/v1/orders/${orderPaidId}/invoice`)
      .set(as(userA.accessToken))
      .expect(200);
    expect(mine.body.invoiceNo).toMatch(/^INV\d{18}$/);

    await request(app.getHttpServer())
      .get(`/v1/orders/${orderPaidId}/invoice`)
      .set(as(userB.accessToken))
      .expect(403);
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderPaidId}/invoice`)
      .set(as(userB.accessToken))
      .send(payload)
      .expect(403);

    const denied = await prisma.auditLog.findMany({
      where: { actorId: userB.userId, resource: 'invoice', result: 'denied' },
      select: { action: true },
    });
    const actions = new Set(denied.map((row) => row.action));
    expect(actions.has('invoice.read')).toBe(true);
    expect(actions.has('invoice.apply')).toBe(true);
  });

  it('抬头校验：企业缺税号 / 个人带税号 / 非法邮箱 400', async () => {
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderCompanyId}/invoice`)
      .set(as(userA.accessToken))
      .send({ ...payload, titleType: 'company', title: '某某科技有限公司' })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderCompanyId}/invoice`)
      .set(as(userA.accessToken))
      .send({ ...payload, taxNo: '91330100MA2ABCDEFG' })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderCompanyId}/invoice`)
      .set(as(userA.accessToken))
      .send({ ...payload, email: 'not-an-email' })
      .expect(400);
  });

  it('企业抬头带税号可开票', async () => {
    const res = await request(app.getHttpServer())
      .post(`/v1/orders/${orderCompanyId}/invoice`)
      .set(as(userA.accessToken))
      .send({
        titleType: 'company',
        title: '某某科技有限公司',
        taxNo: '91330100MA2ABCDEFG',
        email: 'finance@example.com',
      })
      .expect(201);
    expect(res.body.titleType).toBe('company');
    expect(res.body.taxNo).toBe('91330100MA2ABCDEFG');
    expect(res.body.amountCents).toBe(3900);
  });

  it('不可开票状态：待支付 / 全额退款 409；未申请查询 404', async () => {
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderPendingId}/invoice`)
      .set(as(userA.accessToken))
      .send(payload)
      .expect(409);
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderRefundedId}/invoice`)
      .set(as(userA.accessToken))
      .send(payload)
      .expect(409);
    await request(app.getHttpServer())
      .get(`/v1/orders/${orderPendingId}/invoice`)
      .set(as(userA.accessToken))
      .expect(404);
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
