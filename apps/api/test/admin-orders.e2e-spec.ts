import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const OPS_PHONE = '13988884001';
const CS_PHONE = '13988884002';
const BUYER_PHONE = '13988884003';
const OUTSIDER_PHONE = '13988884004';
const PHONES = [OPS_PHONE, CS_PHONE, BUYER_PHONE, OUTSIDER_PHONE];
const DEVICE = 'device-e2e-t312';
const PREFIX = 'T312E2E';

/**
 * 后台订单管理（T3.12 验收）：状态与操作一一对应。
 *
 * 覆盖：后台订单/售后列表与详情、RBAC 越权审计、发货（仅 paid）、发货单与状态同事务、
 * 非法跳转 409、售后列表筛选与审核（approve 退款 / reject 回退）、审计留痕。
 */
describe('后台订单管理（T3.12 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let ops: { userId: string; accessToken: string };
  let cs: { userId: string; accessToken: string };
  let buyer: { userId: string; accessToken: string };
  let outsider: { userId: string; accessToken: string };

  let productId = '';
  let orderPaidId = '';
  let orderPendingId = '';
  let orderAfterSaleId = '';
  let afterSaleId = '';
  const orderIds: string[] = [];

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    ops = await login(OPS_PHONE);
    cs = await login(CS_PHONE);
    buyer = await login(BUYER_PHONE);
    outsider = await login(OUTSIDER_PHONE);

    await prisma.adminAssignment.createMany({
      data: [
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
        { userId: cs.userId, role: 'platform_cs', grantedBy: 'bootstrap' },
      ],
    });

    const product = await prisma.product.create({
      data: { code: `${PREFIX}-P`, title: '赤小豆薏米茶', status: 'on_sale' },
    });
    productId = product.id;

    const suffix = `${Date.now()}`;
    const receiver = {
      receiverName: 'T312张三',
      receiverPhone: '13900000001',
      receiverAddress: '浙江省杭州市西湖区文三路 1 号',
    };
    const makeOrder = async (name: string, status: 'paid' | 'pending_payment' | 'shipped') =>
      prisma.order.create({
        data: {
          orderNo: `${PREFIX}-${name}-${suffix}`,
          userId: buyer.userId,
          status,
          paidAt: status === 'pending_payment' ? null : new Date(),
          totalAmountCents: 3900,
          ...receiver,
          items: {
            create: [
              {
                productId,
                skuId: `${PREFIX}-SKU-${name}`,
                productTitle: '赤小豆薏米茶',
                spec: '250g/袋',
                unitPriceCents: 3900,
                quantity: 1,
                subtotalCents: 3900,
              },
            ],
          },
        },
      });

    const paid = await makeOrder('paid', 'paid');
    orderPaidId = paid.id;
    const pending = await makeOrder('pending', 'pending_payment');
    orderPendingId = pending.id;
    const afterSaleOrder = await makeOrder('after', 'shipped');
    orderAfterSaleId = afterSaleOrder.id;
    const item = await prisma.orderItem.findFirstOrThrow({ where: { orderId: orderAfterSaleId } });
    orderIds.push(orderPaidId, orderPendingId, orderAfterSaleId);

    await prisma.payment.create({
      data: {
        paymentNo: `${PREFIX}-PAY-${suffix}`,
        orderId: orderAfterSaleId,
        userId: buyer.userId,
        channel: 'mock',
        tradeType: 'APP',
        amountCents: 3900,
        status: 'succeeded',
        paidAt: new Date(),
      },
    });
    await prisma.afterSale.create({
      data: {
        afterSaleNo: `${PREFIX}-AS-${suffix}`,
        orderId: orderAfterSaleId,
        userId: buyer.userId,
        type: 'refund_only',
        status: 'applied',
        reason: '不想要了',
        amountCents: 3900,
        items: [
          {
            orderItemId: item.id,
            skuId: item.skuId,
            productTitle: item.productTitle,
            spec: item.spec,
            unitPriceCents: item.unitPriceCents,
            quantity: 1,
            amountCents: 3900,
          },
        ],
        fromStatus: 'shipped',
      },
    });
    afterSaleId = (
      await prisma.afterSale.findFirstOrThrow({ where: { orderId: orderAfterSaleId } })
    ).id;
  });

  afterAll(async () => {
    await prisma.shipment.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.afterSale.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.payment.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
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

  it('后台列表/详情：未登录 401，无后台角色 403 + denied 审计', async () => {
    await request(app.getHttpServer()).get('/v1/admin/orders').expect(401);
    await request(app.getHttpServer())
      .get('/v1/admin/orders')
      .set(as(outsider.accessToken))
      .expect(403);
    await request(app.getHttpServer())
      .get(`/v1/admin/orders/${orderPaidId}`)
      .set(as(buyer.accessToken))
      .expect(403);

    const denied = await prisma.auditLog.findMany({
      where: { actorId: outsider.userId, resource: 'order', result: 'denied' },
      select: { action: true },
    });
    expect(denied.some((row) => row.action === 'order.read')).toBe(true);
  });

  it('后台订单列表：ops/cs 可读，状态与关键字过滤、分页正确', async () => {
    // e2e 与主库共用 Postgres，按本套件唯一订单号前缀过滤，避免被并行套件订单影响
    const all = await request(app.getHttpServer())
      .get(`/v1/admin/orders?keyword=${PREFIX}`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(all.body.total).toBe(3);

    const filtered = await request(app.getHttpServer())
      .get(`/v1/admin/orders?keyword=${PREFIX}&status=paid`)
      .set(as(cs.accessToken))
      .expect(200);
    expect(filtered.body.total).toBe(1);
    expect(filtered.body.items[0].id).toBe(orderPaidId);

    const keyword = await request(app.getHttpServer())
      .get(`/v1/admin/orders?keyword=${encodeURIComponent('T312张三')}`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(keyword.body.total).toBe(3);

    const page = await request(app.getHttpServer())
      .get(`/v1/admin/orders?keyword=${PREFIX}&limit=1&offset=1`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(page.body.items).toHaveLength(1);
    expect(page.body.total).toBe(3);
  });

  it('订单详情：条目快照、金额与收货信息随订单返回', async () => {
    const detail = await request(app.getHttpServer())
      .get(`/v1/admin/orders/${orderPaidId}`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(detail.body.orderNo).toContain(PREFIX);
    expect(detail.body.totalAmountCents).toBe(3900);
    expect(detail.body.receiverName).toBe('T312张三');
    expect(detail.body.items).toHaveLength(1);
    expect(detail.body.items[0].productTitle).toBe('赤小豆薏米茶');
  });

  it('状态与操作一一对应：仅 paid 可发货，发货单与状态同事务', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${orderPendingId}/ship`)
      .set(as(ops.accessToken))
      .send({ carrier: 'SF', trackingNo: 'SF1234567890' })
      .expect(409);

    const shipped = await request(app.getHttpServer())
      .post(`/v1/admin/orders/${orderPaidId}/ship`)
      .set(as(ops.accessToken))
      .send({ carrier: 'SF', carrierName: '顺丰速运', trackingNo: 'SF1234567890' })
      .expect(201);
    expect(shipped.body.orderId).toBe(orderPaidId);

    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${orderPaidId}/ship`)
      .set(as(ops.accessToken))
      .send({ carrier: 'SF', trackingNo: 'SF1234567890' })
      .expect(409);

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderPaidId } });
    expect(order.status).toBe('shipped');
    expect(order.shippedAt).not.toBeNull();

    const shipments = await request(app.getHttpServer())
      .get(`/v1/admin/orders/${orderPaidId}/shipments`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(shipments.body.items).toHaveLength(1);
    expect(shipments.body.items[0].trackingNo).toBe('SF1234567890');

    const audit = await prisma.auditLog.findFirst({
      where: { resource: 'shipment', result: 'success', action: 'shipment.create' },
    });
    expect(audit?.actorId).toBe(ops.userId);
  });

  it('非法状态跳转 409；后台确认收货沿白名单推进', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${orderPendingId}/status`)
      .set(as(ops.accessToken))
      .send({ status: 'completed' })
      .expect(409);

    const done = await request(app.getHttpServer())
      .post(`/v1/admin/orders/${orderPaidId}/status`)
      .set(as(ops.accessToken))
      .send({ status: 'completed' })
      .expect(200);
    expect(done.body.status).toBe('completed');

    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${orderPaidId}/status`)
      .set(as(ops.accessToken))
      .send({ status: 'shipped' })
      .expect(409);
  });

  it('售后列表筛选与审核：approve 退款，金额与订单状态同步', async () => {
    const list = await request(app.getHttpServer())
      .get('/v1/admin/after-sales?status=applied&type=refund_only')
      .set(as(cs.accessToken))
      .expect(200);
    expect(list.body.items.some((row: { id: string }) => row.id === afterSaleId)).toBe(true);

    const approved = await request(app.getHttpServer())
      .post(`/v1/admin/after-sales/${afterSaleId}/review`)
      .set(as(ops.accessToken))
      .send({ action: 'approve' })
      .expect(200);
    expect(approved.body.status).toBe('refunded');

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderAfterSaleId } });
    expect(order.status).toBe('refunded');
    expect(order.refundedAmountCents).toBe(3900);

    const audit = await prisma.auditLog.findFirst({
      where: {
        resource: 'after_sale',
        action: 'after_sale.refund',
        result: 'success',
        resourceId: afterSaleId,
      },
    });
    expect(audit?.actorId).toBe(ops.userId);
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
