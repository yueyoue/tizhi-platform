import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const OPS_PHONE = '13988883401';
const USER_A_PHONE = '13988883402';
const USER_B_PHONE = '13988883403';
const PHONES = [OPS_PHONE, USER_A_PHONE, USER_B_PHONE];
const DEVICE = 'device-e2e-t34';
const PREFIX = 'T34E2E';
const IDEMPOTENCY = 't34-idem-0001';
const ORIGINAL_TITLE = '赤小豆薏米茶';

/**
 * 订单与状态机（T3.4 验收）。
 *
 * 硬验收：快照不随商品改价；非法状态跳转被拒。
 * 另覆盖：服务端定价（S1 客户端价格被忽略）、事务扣库存、幂等防重复下单（S3）、
 * 超卖拦截、取消回补库存、确认收货、owner 越权 403 + denied 审计（S4）、列表过滤。
 */
describe('订单与状态机（T3.4 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let ops: { userId: string; accessToken: string };
  let userA: { userId: string; accessToken: string };
  let userB: { userId: string; accessToken: string };

  let productId = '';
  let skuId = '';
  let order1Id = '';
  let order2Id = '';
  let order3Id = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    ops = await login(OPS_PHONE);
    userA = await login(USER_A_PHONE);
    userB = await login(USER_B_PHONE);

    await prisma.adminAssignment.create({
      data: { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
    });

    const product = await prisma.product.create({
      data: {
        code: `${PREFIX}-P1`,
        title: ORIGINAL_TITLE,
        detail: '配料：赤小豆、薏米',
        status: 'on_sale',
      },
    });
    productId = product.id;
    const sku = await prisma.productSku.create({
      data: { productId, spec: '250g/袋', priceCents: 3900, stock: 10 },
    });
    skuId = sku.id;
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.cartItem.deleteMany({ where: { userId: { in: createdUserIds } } });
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

  it('未登录 401', async () => {
    await request(app.getHttpServer()).get('/v1/orders').expect(401);
    await request(app.getHttpServer())
      .post('/v1/orders')
      .send({
        receiverName: '张三',
        receiverPhone: '13900000001',
        receiverAddress: '浙江省杭州市西湖区文三路 1 号',
      })
      .expect(401);
  });

  it('结算预览：省略 items 时取购物车，金额服务端计算', async () => {
    await request(app.getHttpServer())
      .post('/v1/cart/items')
      .set(as(userA.accessToken))
      .send({ skuId, quantity: 2 })
      .expect(200);

    const preview = await request(app.getHttpServer())
      .post('/v1/orders/preview')
      .set(as(userA.accessToken))
      .send({})
      .expect(200);
    expect(preview.body.seller).toBe('平台自营');
    expect(preview.body.items).toHaveLength(1);
    expect(preview.body.items[0].unitPriceCents).toBe(3900);
    expect(preview.body.totalAmountCents).toBe(7800);
  });

  it('下单：客户端价格被忽略（S1）、库存扣减、购物车清空、订单项为快照', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/orders')
      .set(as(userA.accessToken))
      .send({
        items: [{ skuId, quantity: 2, unitPriceCents: 1, price: 0.01 }],
        receiverName: '张三',
        receiverPhone: '13900000001',
        receiverAddress: '浙江省杭州市西湖区文三路 1 号',
        remark: '放门口',
        idempotencyKey: IDEMPOTENCY,
      })
      .expect(201);

    order1Id = created.body.id;
    expect(created.body.status).toBe('pending_payment');
    expect(created.body.orderNo).toMatch(/^TZ\d{18}$/);
    expect(created.body.totalAmountCents).toBe(7800);
    expect(created.body.items[0].unitPriceCents).toBe(3900);
    expect(created.body.items[0].productTitle).toBe(ORIGINAL_TITLE);
    expect(created.body.items[0].subtotalCents).toBe(7800);
    expect(created.body.receiverName).toBe('张三');

    const sku = await prisma.productSku.findUnique({ where: { id: skuId } });
    expect(sku?.stock).toBe(8);

    const cart = await request(app.getHttpServer())
      .get('/v1/cart')
      .set(as(userA.accessToken))
      .expect(200);
    expect(cart.body.items).toHaveLength(0);
  });

  it('防重复下单：同一幂等键返回同一订单，库存只扣一次', async () => {
    const again = await request(app.getHttpServer())
      .post('/v1/orders')
      .set(as(userA.accessToken))
      .send({
        items: [{ skuId, quantity: 2 }],
        receiverName: '张三',
        receiverPhone: '13900000001',
        receiverAddress: '浙江省杭州市西湖区文三路 1 号',
        idempotencyKey: IDEMPOTENCY,
      })
      .expect(201);
    expect(again.body.id).toBe(order1Id);

    const sku = await prisma.productSku.findUnique({ where: { id: skuId } });
    expect(sku?.stock).toBe(8);

    const count = await prisma.order.count({ where: { userId: userA.userId } });
    expect(count).toBe(1);
  });

  it('快照不随商品改价改标题（硬验收）', async () => {
    await prisma.productSku.update({ where: { id: skuId }, data: { priceCents: 9900 } });
    await prisma.product.update({ where: { id: productId }, data: { title: '改名后的标题' } });

    const detail = await request(app.getHttpServer())
      .get(`/v1/orders/${order1Id}`)
      .set(as(userA.accessToken))
      .expect(200);
    expect(detail.body.items[0].unitPriceCents).toBe(3900);
    expect(detail.body.items[0].productTitle).toBe(ORIGINAL_TITLE);
    expect(detail.body.totalAmountCents).toBe(7800);
  });

  it('超卖拦截：数量超库存 409，库存不变、不建单', async () => {
    await request(app.getHttpServer())
      .post('/v1/orders')
      .set(as(userA.accessToken))
      .send({
        items: [{ skuId, quantity: 99 }],
        receiverName: '张三',
        receiverPhone: '13900000001',
        receiverAddress: '浙江省杭州市西湖区文三路 1 号',
      })
      .expect(409);

    const sku = await prisma.productSku.findUnique({ where: { id: skuId } });
    expect(sku?.stock).toBe(8);
    expect(await prisma.order.count({ where: { userId: userA.userId } })).toBe(1);
  });

  it('非法状态跳转被拒（硬验收）+ 取消回补库存', async () => {
    await request(app.getHttpServer())
      .post(`/v1/orders/${order1Id}/confirm`)
      .set(as(userA.accessToken))
      .expect(409);

    const cancelled = await request(app.getHttpServer())
      .post(`/v1/orders/${order1Id}/cancel`)
      .set(as(userA.accessToken))
      .expect(200);
    expect(cancelled.body.status).toBe('cancelled');
    expect(cancelled.body.cancelledAt).not.toBeNull();

    const sku = await prisma.productSku.findUnique({ where: { id: skuId } });
    expect(sku?.stock).toBe(10);

    await request(app.getHttpServer())
      .post(`/v1/orders/${order1Id}/cancel`)
      .set(as(userA.accessToken))
      .expect(409);
  });

  it('后台状态流转：白名单校验、非法跳转 409、确认收货闭环', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/orders')
      .set(as(userA.accessToken))
      .send({
        items: [{ skuId, quantity: 1 }],
        receiverName: '李四',
        receiverPhone: '13900000002',
        receiverAddress: '浙江省杭州市余杭区文一西路 2 号',
      })
      .expect(201);
    order2Id = created.body.id;
    expect(created.body.totalAmountCents).toBe(9900);

    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${order2Id}/status`)
      .set(as(ops.accessToken))
      .send({ status: 'completed' })
      .expect(409);

    const paid = await request(app.getHttpServer())
      .post(`/v1/admin/orders/${order2Id}/status`)
      .set(as(ops.accessToken))
      .send({ status: 'paid' })
      .expect(200);
    expect(paid.body.status).toBe('paid');
    expect(paid.body.paidAt).not.toBeNull();

    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${order2Id}/status`)
      .set(as(ops.accessToken))
      .send({ status: 'paid' })
      .expect(409);

    await request(app.getHttpServer())
      .post(`/v1/orders/${order2Id}/cancel`)
      .set(as(userA.accessToken))
      .expect(409);

    const shipped = await request(app.getHttpServer())
      .post(`/v1/admin/orders/${order2Id}/status`)
      .set(as(ops.accessToken))
      .send({ status: 'shipped' })
      .expect(200);
    expect(shipped.body.status).toBe('shipped');

    const completed = await request(app.getHttpServer())
      .post(`/v1/orders/${order2Id}/confirm`)
      .set(as(userA.accessToken))
      .expect(200);
    expect(completed.body.status).toBe('completed');

    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${order2Id}/status`)
      .set(as(ops.accessToken))
      .send({ status: 'shipped' })
      .expect(409);
  });

  it('越权：他人订单读/取消 403 且写 denied 审计，本人列表不含他人订单', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/orders')
      .set(as(userA.accessToken))
      .send({
        items: [{ skuId, quantity: 1 }],
        receiverName: '王五',
        receiverPhone: '13900000003',
        receiverAddress: '浙江省杭州市滨江区江南大道 3 号',
      })
      .expect(201);
    order3Id = created.body.id;

    await request(app.getHttpServer())
      .get(`/v1/orders/${order3Id}`)
      .set(as(userB.accessToken))
      .expect(403);

    const denied = await prisma.auditLog.findFirst({
      where: { action: 'order.read', resourceId: order3Id, result: 'denied' },
    });
    expect(denied).not.toBeNull();
    expect(denied?.actorId).toBe(userB.userId);

    await request(app.getHttpServer())
      .post(`/v1/orders/${order3Id}/cancel`)
      .set(as(userB.accessToken))
      .expect(403);

    const deniedCancel = await prisma.auditLog.findFirst({
      where: { action: 'order.cancel', resourceId: order3Id, result: 'denied' },
    });
    expect(deniedCancel).not.toBeNull();

    const listB = await request(app.getHttpServer())
      .get('/v1/orders')
      .set(as(userB.accessToken))
      .expect(200);
    expect(listB.body.items).toHaveLength(0);
    expect(listB.body.total).toBe(0);
  });

  it('订单列表：按状态过滤与分页', async () => {
    const pending = await request(app.getHttpServer())
      .get('/v1/orders?status=pending_payment')
      .set(as(userA.accessToken))
      .expect(200);
    const pendingIds = (pending.body.items as { id: string }[]).map((item) => item.id);
    expect(pendingIds).toContain(order3Id);
    expect(pendingIds).not.toContain(order1Id);
    expect(pendingIds).not.toContain(order2Id);

    const page = await request(app.getHttpServer())
      .get('/v1/orders?limit=1')
      .set(as(userA.accessToken))
      .expect(200);
    expect(page.body.items).toHaveLength(1);
    expect(page.body.total).toBe(3);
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
