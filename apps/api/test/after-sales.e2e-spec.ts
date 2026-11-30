import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const OPS_PHONE = '13988883801';
const REVIEWER_PHONE = '13988883802';
const USER_A_PHONE = '13988883803';
const USER_B_PHONE = '13988883804';
const PHONES = [OPS_PHONE, REVIEWER_PHONE, USER_A_PHONE, USER_B_PHONE];
const DEVICE = 'device-e2e-t38';
const PREFIX = 'T38E2E';

/**
 * 售后与退款（T3.8 验收）。
 *
 * 硬验收：部分退后金额与库存正确回滚。
 * 另覆盖：七天无理由、仅退款不回滚库存、拒绝回退订单状态、越权 403 + denied 审计、
 * 金额篡改被忽略（S1）、进行中售后重复申请 409、全额退后订单 refunded。
 */
describe('售后与退款（T3.8 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let ops: { userId: string; accessToken: string };
  let reviewer: { userId: string; accessToken: string };
  let userA: { userId: string; accessToken: string };
  let userB: { userId: string; accessToken: string };

  let productId = '';
  let sku1 = '';
  let sku2 = '';
  const orderIds: string[] = [];
  let orderPartialId = '';
  let itemPartialId = '';
  let orderPaidId = '';
  let itemPaidId = '';
  let orderOldId = '';
  let orderShippedId = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    ops = await login(OPS_PHONE);
    reviewer = await login(REVIEWER_PHONE);
    userA = await login(USER_A_PHONE);
    userB = await login(USER_B_PHONE);

    await prisma.adminAssignment.createMany({
      data: [
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
        { userId: reviewer.userId, role: 'compliance_reviewer', grantedBy: 'bootstrap' },
      ],
    });

    const product = await prisma.product.create({
      data: { code: `${PREFIX}-P`, title: '赤小豆薏米茶', status: 'on_sale' },
    });
    productId = product.id;
    const stock1 = await prisma.productSku.create({
      data: { productId, spec: '250g/袋', priceCents: 3900, stock: 8 },
    });
    sku1 = stock1.id;
    const stock2 = await prisma.productSku.create({
      data: { productId, spec: '500g/袋', priceCents: 3900, stock: 5 },
    });
    sku2 = stock2.id;

    const suffix = `${Date.now()}`;
    const receiver = {
      receiverName: '张三',
      receiverPhone: '13900000001',
      receiverAddress: '浙江省杭州市西湖区文三路 1 号',
    };
    const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 3_600_000);

    const partial = await prisma.order.create({
      data: {
        orderNo: `T38-${suffix}-1`,
        userId: userA.userId,
        status: 'completed',
        completedAt: daysAgo(2),
        paidAt: daysAgo(3),
        totalAmountCents: 7800,
        ...receiver,
        items: {
          create: [
            {
              productId,
              skuId: sku1,
              productTitle: '赤小豆薏米茶',
              spec: '250g/袋',
              unitPriceCents: 3900,
              quantity: 2,
              subtotalCents: 7800,
            },
          ],
        },
      },
      include: { items: true },
    });
    orderPartialId = partial.id;
    itemPartialId = partial.items[0].id;

    const paid = await prisma.order.create({
      data: {
        orderNo: `T38-${suffix}-2`,
        userId: userA.userId,
        status: 'paid',
        paidAt: new Date(),
        totalAmountCents: 3900,
        ...receiver,
        items: {
          create: [
            {
              productId,
              skuId: sku2,
              productTitle: '赤小豆薏米茶',
              spec: '500g/袋',
              unitPriceCents: 3900,
              quantity: 1,
              subtotalCents: 3900,
            },
          ],
        },
      },
      include: { items: true },
    });
    orderPaidId = paid.id;
    itemPaidId = paid.items[0].id;

    const old = await prisma.order.create({
      data: {
        orderNo: `T38-${suffix}-3`,
        userId: userA.userId,
        status: 'completed',
        completedAt: daysAgo(8),
        paidAt: daysAgo(9),
        totalAmountCents: 3900,
        ...receiver,
        items: {
          create: [
            {
              productId,
              skuId: sku2,
              productTitle: '赤小豆薏米茶',
              spec: '500g/袋',
              unitPriceCents: 3900,
              quantity: 1,
              subtotalCents: 3900,
            },
          ],
        },
      },
    });
    orderOldId = old.id;

    const shipped = await prisma.order.create({
      data: {
        orderNo: `T38-${suffix}-4`,
        userId: userA.userId,
        status: 'shipped',
        paidAt: daysAgo(1),
        totalAmountCents: 3900,
        ...receiver,
        items: {
          create: [
            {
              productId,
              skuId: sku2,
              productTitle: '赤小豆薏米茶',
              spec: '500g/袋',
              unitPriceCents: 3900,
              quantity: 1,
              subtotalCents: 3900,
            },
          ],
        },
      },
    });
    orderShippedId = shipped.id;
    orderIds.push(orderPartialId, orderPaidId, orderOldId, orderShippedId);

    for (const [index, orderId] of [orderPartialId, orderPaidId, orderShippedId].entries()) {
      await prisma.payment.create({
        data: {
          paymentNo: `T38PAY${suffix}${index}`,
          orderId,
          userId: userA.userId,
          channel: 'mock',
          tradeType: 'APP',
          amountCents: 3900,
          status: 'succeeded',
          paidAt: new Date(),
        },
      });
    }
  });

  afterAll(async () => {
    await prisma.afterSale.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.payment.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    await prisma.productSku.deleteMany({ where: { productId } });
    await prisma.product.deleteMany({ where: { id: productId } });
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('未登录 401；无 order:write 的后台角色审核 403', async () => {
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderPartialId}/after-sales`)
      .send({
        type: 'return_refund',
        reason: '七天无理由',
        items: [{ orderItemId: itemPartialId, quantity: 1 }],
      })
      .expect(401);

    await request(app.getHttpServer())
      .post('/v1/admin/after-sales/not-exists/review')
      .set(as(reviewer.accessToken))
      .send({ action: 'approve' })
      .expect(403);
  });

  it('部分退申请：金额服务端计算（客户端金额被忽略），订单转退款中、库存暂不动', async () => {
    const applied = await request(app.getHttpServer())
      .post(`/v1/orders/${orderPartialId}/after-sales`)
      .set(as(userA.accessToken))
      .send({
        type: 'return_refund',
        reason: '七天无理由',
        items: [{ orderItemId: itemPartialId, quantity: 1 }],
        amountCents: 1,
      })
      .expect(201);

    expect(applied.body.afterSaleNo).toMatch(/^AS\d{18}$/);
    expect(applied.body.status).toBe('applied');
    expect(applied.body.amountCents).toBe(3900);
    expect(applied.body.fromStatus).toBe('completed');
    expect(applied.body.items[0].quantity).toBe(1);

    const order = await prisma.order.findUnique({ where: { id: orderPartialId } });
    expect(order?.status).toBe('refunding');
    const sku = await prisma.productSku.findUnique({ where: { id: sku1 } });
    expect(sku?.stock).toBe(8);

    await request(app.getHttpServer())
      .post(`/v1/orders/${orderPartialId}/after-sales`)
      .set(as(userA.accessToken))
      .send({
        type: 'return_refund',
        reason: '重复申请',
        items: [{ orderItemId: itemPartialId, quantity: 1 }],
      })
      .expect(409);
  });

  it('硬验收（部分退）：退款后金额累计、库存 +1、订单回到 completed', async () => {
    const list = await request(app.getHttpServer())
      .get(`/v1/orders/${orderPartialId}/after-sales`)
      .set(as(userA.accessToken))
      .expect(200);
    const afterSaleId = list.body.items[0].id as string;

    const approved = await request(app.getHttpServer())
      .post(`/v1/admin/after-sales/${afterSaleId}/review`)
      .set(as(ops.accessToken))
      .send({ action: 'approve' })
      .expect(200);
    expect(approved.body.status).toBe('refunded');
    expect(approved.body.refundedAt).not.toBeNull();

    const order = await prisma.order.findUnique({ where: { id: orderPartialId } });
    expect(order?.refundedAmountCents).toBe(3900);
    expect(order?.status).toBe('completed');

    const item = await prisma.orderItem.findUnique({ where: { id: itemPartialId } });
    expect(item?.refundedQuantity).toBe(1);

    const sku = await prisma.productSku.findUnique({ where: { id: sku1 } });
    expect(sku?.stock).toBe(9);

    const audit = await prisma.auditLog.findFirst({
      where: { action: 'after_sale.refund', resourceId: afterSaleId, result: 'success' },
    });
    expect(audit).not.toBeNull();
  });

  it('退剩余数量后全额退：订单 refunded、库存回满、累计金额 = 订单总额', async () => {
    const applied = await request(app.getHttpServer())
      .post(`/v1/orders/${orderPartialId}/after-sales`)
      .set(as(userA.accessToken))
      .send({
        type: 'return_refund',
        reason: '剩余一件',
        items: [{ orderItemId: itemPartialId, quantity: 1 }],
      })
      .expect(201);

    const approved = await request(app.getHttpServer())
      .post(`/v1/admin/after-sales/${applied.body.id}/review`)
      .set(as(ops.accessToken))
      .send({ action: 'approve' })
      .expect(200);
    expect(approved.body.status).toBe('refunded');

    const order = await prisma.order.findUnique({ where: { id: orderPartialId } });
    expect(order?.refundedAmountCents).toBe(7800);
    expect(order?.status).toBe('refunded');

    const item = await prisma.orderItem.findUnique({ where: { id: itemPartialId } });
    expect(item?.refundedQuantity).toBe(2);

    const sku = await prisma.productSku.findUnique({ where: { id: sku1 } });
    expect(sku?.stock).toBe(10);
  });

  it('七天无理由：completed 超过 7 天拒绝申请', async () => {
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderOldId}/after-sales`)
      .set(as(userA.accessToken))
      .send({ type: 'refund_only', reason: '超过七天', items: [{ orderItemId: 'x', quantity: 1 }] })
      .expect(409);
  });

  it('仅退款：全额退后订单 refunded，库存不回滚', async () => {
    const applied = await request(app.getHttpServer())
      .post(`/v1/orders/${orderPaidId}/after-sales`)
      .set(as(userA.accessToken))
      .send({
        type: 'refund_only',
        reason: '未发货协商退款',
        items: [{ orderItemId: itemPaidId, quantity: 1 }],
      })
      .expect(201);
    expect(applied.body.amountCents).toBe(3900);

    await request(app.getHttpServer())
      .post(`/v1/admin/after-sales/${applied.body.id}/review`)
      .set(as(ops.accessToken))
      .send({ action: 'approve' })
      .expect(200);

    const order = await prisma.order.findUnique({ where: { id: orderPaidId } });
    expect(order?.status).toBe('refunded');
    expect(order?.refundedAmountCents).toBe(3900);

    const sku = await prisma.productSku.findUnique({ where: { id: sku2 } });
    expect(sku?.stock).toBe(5);
  });

  it('拒绝售后：回退订单原状态，金额与库存不变', async () => {
    const shippedItem = await prisma.orderItem.findFirst({ where: { orderId: orderShippedId } });
    const applied2 = await request(app.getHttpServer())
      .post(`/v1/orders/${orderShippedId}/after-sales`)
      .set(as(userA.accessToken))
      .send({
        type: 'return_refund',
        reason: '不想要了',
        items: [{ orderItemId: shippedItem?.id, quantity: 1 }],
      })
      .expect(201);

    const rejected = await request(app.getHttpServer())
      .post(`/v1/admin/after-sales/${applied2.body.id}/review`)
      .set(as(ops.accessToken))
      .send({ action: 'reject', reason: '商品已拆封影响二次销售' })
      .expect(200);
    expect(rejected.body.status).toBe('rejected');
    expect(rejected.body.rejectReason).toContain('拆封');

    const order = await prisma.order.findUnique({ where: { id: orderShippedId } });
    expect(order?.status).toBe('shipped');
    expect(order?.refundedAmountCents).toBe(0);

    const sku = await prisma.productSku.findUnique({ where: { id: sku2 } });
    expect(sku?.stock).toBe(5);
  });

  it('越权：他人订单申请/查询售后 403，且写 denied 审计', async () => {
    const item = await prisma.orderItem.findFirst({ where: { orderId: orderShippedId } });
    await request(app.getHttpServer())
      .post(`/v1/orders/${orderShippedId}/after-sales`)
      .set(as(userB.accessToken))
      .send({
        type: 'refund_only',
        reason: '越权尝试',
        items: [{ orderItemId: item?.id, quantity: 1 }],
      })
      .expect(403);

    await request(app.getHttpServer())
      .get(`/v1/orders/${orderShippedId}/after-sales`)
      .set(as(userB.accessToken))
      .expect(403);

    const denied = await prisma.auditLog.findMany({
      where: { actorId: userB.userId, resource: 'after_sale', result: 'denied' },
      select: { action: true },
    });
    const actions = new Set(denied.map((row) => row.action));
    expect(actions.has('after_sale.apply')).toBe(true);
    expect(actions.has('after_sale.read')).toBe(true);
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
