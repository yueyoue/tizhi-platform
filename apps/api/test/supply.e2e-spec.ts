import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const SUPPLIER_A_PHONE = '13988884301';
const SUPPLIER_B_PHONE = '13988884302';
const OPS_PHONE = '13988884303';
const FINANCE_PHONE = '13988884304';
const PLAIN_PHONE = '13988884305';
const PHONES = [SUPPLIER_A_PHONE, SUPPLIER_B_PHONE, OPS_PHONE, FINANCE_PHONE, PLAIN_PHONE];
const DEVICE = 'device-e2e-t313';
const PREFIX = 'T313E2E';
const CONSUMER_PHONE = '13900009999';
const CONSUMER_ADDRESS = '浙江省杭州市西湖区文三路 99 号';

/**
 * 供货商域（T3.13 验收）：self 数据域隔离 + S7 响应不返回用户信息。
 *
 * 覆盖：供货资料提交/审核、采购单创建与发货完成、结算金额服务端汇总、
 * 跨供货商越权 403 + denied 审计、响应无手机号/收货地址/userId。
 */
describe('供货商域（T3.13 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let supplierA: { userId: string; accessToken: string };
  let supplierB: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };
  let finance: { userId: string; accessToken: string };
  let plain: { userId: string; accessToken: string };

  let productId = '';
  let supplierAId = '';
  let supplierBId = '';
  let supplyProductId = '';
  let supplyOrderId = '';
  let consumerOrderId = '';
  const supplierIds: string[] = [];
  const supplyOrderIds: string[] = [];

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    supplierA = await login(SUPPLIER_A_PHONE);
    supplierB = await login(SUPPLIER_B_PHONE);
    ops = await login(OPS_PHONE);
    finance = await login(FINANCE_PHONE);
    plain = await login(PLAIN_PHONE);

    await prisma.adminAssignment.createMany({
      data: [
        { userId: supplierA.userId, role: 'supplier', grantedBy: 'bootstrap' },
        { userId: supplierB.userId, role: 'supplier', grantedBy: 'bootstrap' },
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
        { userId: finance.userId, role: 'platform_finance', grantedBy: 'bootstrap' },
      ],
    });

    const suffix = `${Date.now()}`;
    const a = await prisma.supplier.create({
      data: {
        supplierNo: `${PREFIX}-S1-${suffix}`,
        name: '甲供货商',
        userId: supplierA.userId,
        contactName: '甲联系人',
        contactPhone: '13900008888',
      },
    });
    const b = await prisma.supplier.create({
      data: {
        supplierNo: `${PREFIX}-S2-${suffix}`,
        name: '乙供货商',
        userId: supplierB.userId,
      },
    });
    supplierAId = a.id;
    supplierBId = b.id;
    supplierIds.push(a.id, b.id);

    const product = await prisma.product.create({
      data: { code: `${PREFIX}-P`, title: '赤小豆薏米茶', status: 'on_sale' },
    });
    productId = product.id;

    const consumer = await prisma.order.create({
      data: {
        orderNo: `${PREFIX}-CONSUMER-${suffix}`,
        userId: plain.userId,
        status: 'paid',
        paidAt: new Date(),
        totalAmountCents: 3900,
        receiverName: '消费者张三',
        receiverPhone: CONSUMER_PHONE,
        receiverAddress: CONSUMER_ADDRESS,
        items: {
          create: [
            {
              productId,
              skuId: `${PREFIX}-SKU`,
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
    consumerOrderId = consumer.id;
  });

  afterAll(async () => {
    await prisma.settlement.deleteMany({ where: { supplierId: { in: supplierIds } } });
    await prisma.supplyOrder.deleteMany({ where: { id: { in: supplyOrderIds } } });
    await prisma.supplyProduct.deleteMany({ where: { supplierId: { in: supplierIds } } });
    await prisma.order.deleteMany({ where: { id: consumerOrderId } });
    await prisma.supplier.deleteMany({ where: { id: { in: supplierIds } } });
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

  it('未登录 401，普通用户无供货/后台角色 403', async () => {
    await request(app.getHttpServer()).get('/v1/supplier/profile').expect(401);
    await request(app.getHttpServer())
      .get('/v1/supplier/products')
      .set(as(plain.accessToken))
      .expect(403);
    await request(app.getHttpServer())
      .get('/v1/supplier/settlements')
      .set(as(plain.accessToken))
      .expect(403);
  });

  it('供货商提交供货商品，金额字段由服务端定价（S1）', async () => {
    const profile = await request(app.getHttpServer())
      .get('/v1/supplier/profile')
      .set(as(supplierA.accessToken))
      .expect(200);
    expect(profile.body.name).toBe('甲供货商');
    expect(profile.body.userId).toBeUndefined();

    const created = await request(app.getHttpServer())
      .post('/v1/supplier/products')
      .set(as(supplierA.accessToken))
      .send({
        productId,
        supplyPriceCents: 2500,
        availableStock: 10,
        qualificationKeys: ['qual/t313.pdf'],
        amountCents: 1,
      })
      .expect(200);
    expect(created.body.status).toBe('submitted');
    expect(created.body.supplyPriceCents).toBe(2500);
    supplyProductId = created.body.id;
  });

  it('self 数据域：跨供货商读取商品与供货单 403 + denied 审计', async () => {
    await request(app.getHttpServer())
      .get(`/v1/supplier/products/${supplyProductId}`)
      .set(as(supplierB.accessToken))
      .expect(403);

    const denied = await prisma.auditLog.findMany({
      where: { actorId: supplierB.userId, resource: 'supply', result: 'denied' },
      select: { action: true },
    });
    expect(denied.some((row) => row.action === 'supply_product.read')).toBe(true);
  });

  it('平台审核供货商品后创建采购单，供货价与库存由服务端控制', async () => {
    const approved = await request(app.getHttpServer())
      .post(`/v1/admin/supply/products/${supplyProductId}/review`)
      .set(as(ops.accessToken))
      .send({ action: 'approve' })
      .expect(200);
    expect(approved.body.status).toBe('approved');

    const created = await request(app.getHttpServer())
      .post('/v1/admin/supply/orders')
      .set(as(ops.accessToken))
      .send({ supplyProductId, quantity: 2, amountCents: 1 })
      .expect(200);
    expect(created.body.amountCents).toBe(5000);
    expect(created.body.supplyPriceCents).toBe(2500);
    supplyOrderId = created.body.id;
    supplyOrderIds.push(supplyOrderId);

    const product = await prisma.supplyProduct.findUniqueOrThrow({
      where: { id: supplyProductId },
    });
    expect(product.availableStock).toBe(8);

    await request(app.getHttpServer())
      .get(`/v1/supplier/orders/${supplyOrderId}`)
      .set(as(supplierB.accessToken))
      .expect(403);
    const denied = await prisma.auditLog.findFirst({
      where: {
        actorId: supplierB.userId,
        action: 'supply_order.read',
        resource: 'supply',
        result: 'denied',
      },
    });
    expect(denied?.resourceId).toBe(supplyOrderId);
  });

  it('S7：供货商接口响应不含手机号、收货地址或用户 id', async () => {
    const paths = [
      `/v1/supplier/orders/${supplyOrderId}`,
      '/v1/supplier/orders',
      '/v1/supplier/products',
      '/v1/supplier/settlements',
    ];
    for (const path of paths) {
      const res = await request(app.getHttpServer())
        .get(path)
        .set(as(supplierA.accessToken))
        .expect(200);
      const text = JSON.stringify(res.body);
      expect(text).not.toContain('receiverPhone');
      expect(text).not.toContain('receiverAddress');
      expect(text).not.toContain('userId');
      expect(text).not.toContain(CONSUMER_PHONE);
      expect(text).not.toContain(CONSUMER_ADDRESS);
    }
  });

  it('供货单发货与完成：状态流转有服务端单控', async () => {
    const shipped = await request(app.getHttpServer())
      .post(`/v1/supplier/orders/${supplyOrderId}/ship`)
      .set(as(supplierA.accessToken))
      .send({ carrier: 'SF', trackingNo: 'SF3131234567' })
      .expect(200);
    expect(shipped.body.status).toBe('shipped');

    await request(app.getHttpServer())
      .post(`/v1/supplier/orders/${supplyOrderId}/ship`)
      .set(as(supplierA.accessToken))
      .send({ carrier: 'SF', trackingNo: 'SF3131234567' })
      .expect(409);

    const done = await request(app.getHttpServer())
      .post(`/v1/admin/supply/orders/${supplyOrderId}/complete`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(done.body.status).toBe('completed');
  });

  it('结算单金额按完成供货单汇总，客户端金额被忽略（S1）', async () => {
    const periodStart = new Date(Date.now() - 86_400_000).toISOString();
    const periodEnd = new Date(Date.now() + 86_400_000).toISOString();
    const payload = {
      supplierId: supplierAId,
      periodStart,
      periodEnd,
      deductionCents: 500,
      invoiceNo: `FP-${PREFIX}`,
      amountCents: 1,
    };

    const created = await request(app.getHttpServer())
      .post('/v1/admin/supply/settlements')
      .set(as(finance.accessToken))
      .send(payload)
      .expect(200);
    expect(created.body.amountCents).toBe(4500);
    expect(created.body.deductionCents).toBe(500);

    await request(app.getHttpServer())
      .post('/v1/admin/supply/settlements')
      .set(as(finance.accessToken))
      .send(payload)
      .expect(409);

    const mine = await request(app.getHttpServer())
      .get('/v1/supplier/settlements')
      .set(as(supplierA.accessToken))
      .expect(200);
    expect(mine.body.total).toBe(1);
    expect(mine.body.items[0].amountCents).toBe(4500);

    const other = await request(app.getHttpServer())
      .get('/v1/supplier/settlements')
      .set(as(supplierB.accessToken))
      .expect(200);
    expect(other.body.total).toBe(0);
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
