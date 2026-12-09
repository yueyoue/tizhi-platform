import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const OPS_PHONE = '13988884201';
const BUYER_PHONE = '13988884202';
const OTHER_PHONE = '13988884203';
const PHONES = [OPS_PHONE, BUYER_PHONE, OTHER_PHONE];
const DEVICE = 'device-e2e-t310';
const PREFIX = 'T310E2E';

/**
 * 商品评价（T3.10 验收）。
 *
 * 硬验收：非购买用户评价被拒；含功效词被拦。
 * 另覆盖：订单状态校验、重复评价 409、合规命中留痕、商家回复合规、隐藏与前台列表、
 * 后台 RBAC 越权 403 + denied 审计。
 */
describe('商品评价（T3.10 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let ops: { userId: string; accessToken: string };
  let buyer: { userId: string; accessToken: string };
  let other: { userId: string; accessToken: string };

  let productId = '';
  let orderDoneId = '';
  let orderPendingId = '';
  let orderOtherId = '';
  let orderBadTextId = '';
  let reviewId = '';
  const orderIds: string[] = [];

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    ops = await login(OPS_PHONE);
    buyer = await login(BUYER_PHONE);
    other = await login(OTHER_PHONE);

    await prisma.adminAssignment.create({
      data: { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
    });

    const product = await prisma.product.create({
      data: { code: `${PREFIX}-P`, title: '赤小豆薏米茶', status: 'on_sale' },
    });
    productId = product.id;

    const suffix = `${Date.now()}`;
    const receiver = {
      receiverName: '张三',
      receiverPhone: '13900000001',
      receiverAddress: '浙江省杭州市西湖区文三路 1 号',
    };
    const makeOrder = async (
      name: string,
      userId: string,
      status: 'completed' | 'pending_payment',
    ) =>
      prisma.order.create({
        data: {
          orderNo: `${PREFIX}-${name}-${suffix}`,
          userId,
          status,
          paidAt: status === 'completed' ? new Date() : null,
          completedAt: status === 'completed' ? new Date() : null,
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

    orderDoneId = (await makeOrder('done', buyer.userId, 'completed')).id;
    orderPendingId = (await makeOrder('pending', buyer.userId, 'pending_payment')).id;
    orderOtherId = (await makeOrder('other', other.userId, 'completed')).id;
    orderBadTextId = (await makeOrder('badtext', buyer.userId, 'completed')).id;
    orderIds.push(orderDoneId, orderPendingId, orderOtherId, orderBadTextId);
  });

  afterAll(async () => {
    await prisma.review.deleteMany({ where: { orderId: { in: orderIds } } });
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

  it('未登录 401', async () => {
    await request(app.getHttpServer())
      .post('/v1/reviews')
      .send({ orderId: orderDoneId, productId, rating: 5, content: '包装严实，日期新鲜' })
      .expect(401);
  });

  it('购买用户评价成功：商品标题取订单快照，评分与正文落库', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/reviews')
      .set(as(buyer.accessToken))
      .send({ orderId: orderDoneId, productId, rating: 5, content: '包装严实，日期新鲜' })
      .expect(201);
    expect(res.body.rating).toBe(5);
    expect(res.body.productTitle).toBe('赤小豆薏米茶');
    expect(res.body.userId).toBeUndefined();
    reviewId = res.body.id;

    const stored = await prisma.review.findUnique({ where: { id: reviewId } });
    expect(stored?.userId).toBe(buyer.userId);
    expect(stored?.content).toBe('包装严实，日期新鲜');
  });

  it('商品评价列表公开可读、只显示未隐藏项', async () => {
    const list = await request(app.getHttpServer())
      .get(`/v1/products/${productId}/reviews`)
      .expect(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0].id).toBe(reviewId);
    expect(list.body.items[0].userId).toBeUndefined();
  });

  it('购买校验：他人订单 403 + denied 审计、待支付 409、未购商品 400', async () => {
    await request(app.getHttpServer())
      .post('/v1/reviews')
      .set(as(other.accessToken))
      .send({ orderId: orderDoneId, productId, rating: 5, content: '想给别人的订单评价' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/v1/reviews')
      .set(as(buyer.accessToken))
      .send({ orderId: orderPendingId, productId, rating: 4, content: '还没付款就来评价' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/v1/reviews')
      .set(as(buyer.accessToken))
      .send({
        orderId: orderDoneId,
        productId: 'not-in-order',
        rating: 4,
        content: '这个商品没有买过',
      })
      .expect(400);

    const denied = await prisma.auditLog.findFirst({
      where: { actorId: other.userId, resource: 'review', result: 'denied' },
    });
    expect(denied?.action).toBe('review.apply');
  });

  it('重复评价 409（同订单同商品一评）', async () => {
    await request(app.getHttpServer())
      .post('/v1/reviews')
      .set(as(buyer.accessToken))
      .send({ orderId: orderDoneId, productId, rating: 1, content: '同一商品再评一次' })
      .expect(409);
  });

  it('含功效词被拦 400，并写 review_reply 命中日志', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/reviews')
      .set(as(buyer.accessToken))
      .send({
        orderId: orderBadTextId,
        productId,
        rating: 5,
        content: '坚持吃祛湿效果更好',
      })
      .expect(400);
    expect(res.body.message).toContain('祛湿');

    const hits = await prisma.complianceHitLog.findMany({
      where: {
        scene: 'review_reply',
        subjectType: 'review',
        subjectId: orderBadTextId,
        field: 'content',
      },
    });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((hit) => hit.ruleId === 'C3')).toBe(true);
  });

  it('后台列表：无后台角色 403 + denied 审计；运营可读', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/reviews')
      .set(as(other.accessToken))
      .expect(403);
    const denied = await prisma.auditLog.findFirst({
      where: { actorId: other.userId, resource: 'order', result: 'denied' },
    });
    expect(denied?.action).toBe('order.read');

    const list = await request(app.getHttpServer())
      // 按本用例商品过滤，避免与并行 e2e 新增的评价串扰总数
      .get(`/v1/admin/reviews?productId=${productId}`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0].userId).toBe(buyer.userId);
  });

  it('商家回复同样过词库：命中 400、合法回复 200 且前台可见', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/reviews/${reviewId}/reply`)
      .set(as(ops.accessToken))
      .send({ reply: '坚持吃祛湿效果更好' })
      .expect(400);

    const hits = await prisma.complianceHitLog.findMany({
      where: {
        scene: 'review_reply',
        subjectType: 'review',
        subjectId: reviewId,
        field: 'reply',
      },
    });
    expect(hits.length).toBeGreaterThan(0);

    const replied = await request(app.getHttpServer())
      .post(`/v1/admin/reviews/${reviewId}/reply`)
      .set(as(ops.accessToken))
      .send({ reply: '感谢支持，建议按包装说明食用' })
      .expect(200);
    expect(replied.body.reply).toContain('感谢支持');
    expect(replied.body.replyBy).toBe(ops.userId);

    const list = await request(app.getHttpServer())
      .get(`/v1/products/${productId}/reviews`)
      .expect(200);
    expect(list.body.items[0].reply).toContain('感谢支持');
  });

  it('隐藏评价后前台不再展示，后台可按 hidden 筛选', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/reviews/${reviewId}/hidden`)
      .set(as(ops.accessToken))
      .send({ hidden: true })
      .expect(200);

    const publicList = await request(app.getHttpServer())
      .get(`/v1/products/${productId}/reviews`)
      .expect(200);
    expect(publicList.body.total).toBe(0);

    const adminList = await request(app.getHttpServer())
      .get(`/v1/admin/reviews?hidden=true&productId=${productId}`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(adminList.body.total).toBe(1);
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
