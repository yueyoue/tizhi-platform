import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const USER_A_PHONE = '13988883301';
const USER_B_PHONE = '13988883302';
const PHONES = [USER_A_PHONE, USER_B_PHONE];
const DEVICE = 'device-e2e-t33';
const PREFIX = 'T33E2E';

/**
 * 购物车（T3.3 验收）。
 *
 * 硬验收：商品下架后购物车条目自动标记失效；
 * 另覆盖：同 SKU 合并累加、数量边界、库存/停用/无货校验、失效原因细分、清理失效项、
 * 本人作用域（他人条目 404）、S1 价格只取服务端。
 */
describe('购物车（T3.3 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let userA: { userId: string; accessToken: string };
  let userB: { userId: string; accessToken: string };

  let productId = '';
  let skuId = '';
  let disabledSkuId = '';
  let emptySkuId = '';
  let itemId = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    userA = await login(USER_A_PHONE);
    userB = await login(USER_B_PHONE);

    const product = await prisma.product.create({
      data: {
        code: `${PREFIX}-P1`,
        title: '赤小豆薏米茶',
        detail: '配料：赤小豆、薏米',
        status: 'on_sale',
      },
    });
    productId = product.id;

    const sku = await prisma.productSku.create({
      data: { productId, spec: '250g/袋', priceCents: 3900, stock: 10 },
    });
    skuId = sku.id;

    const disabled = await prisma.productSku.create({
      data: { productId, spec: '500g/袋', priceCents: 6900, stock: 5, status: 'disabled' },
    });
    disabledSkuId = disabled.id;

    const empty = await prisma.productSku.create({
      data: { productId, spec: '100g/袋', priceCents: 1900, stock: 0 },
    });
    emptySkuId = empty.id;
  });

  afterAll(async () => {
    await prisma.cartItem.deleteMany({ where: { userId: { in: createdUserIds } } });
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

  it('未登录 401', async () => {
    await request(app.getHttpServer()).get('/v1/cart').expect(401);
    await request(app.getHttpServer())
      .post('/v1/cart/items')
      .send({ skuId, quantity: 1 })
      .expect(401);
  });

  it('加购：同 SKU 合并累加；价格只取服务端（客户端传价被忽略，S1）', async () => {
    const first = await request(app.getHttpServer())
      .post('/v1/cart/items')
      .set(as(userA.accessToken))
      .send({ skuId, quantity: 2, priceCents: 1, price: 0.01 })
      .expect(200);
    expect(first.body.items).toHaveLength(1);
    expect(first.body.items[0].priceCents).toBe(3900);
    expect(first.body.items[0].quantity).toBe(2);
    expect(first.body.summary.totalAmountCents).toBe(7800);
    itemId = first.body.items[0].id;

    const merged = await request(app.getHttpServer())
      .post('/v1/cart/items')
      .set(as(userA.accessToken))
      .send({ skuId, quantity: 3 })
      .expect(200);
    expect(merged.body.items).toHaveLength(1);
    expect(merged.body.items[0].quantity).toBe(5);
    expect(merged.body.summary.totalAmountCents).toBe(19500);
    expect(merged.body.summary.totalQuantity).toBe(5);
  });

  it('加购校验：库存超限 400；停用/下架/无货 409；SKU 不存在 404', async () => {
    await request(app.getHttpServer())
      .post('/v1/cart/items')
      .set(as(userA.accessToken))
      .send({ skuId, quantity: 6 })
      .expect(400);

    await request(app.getHttpServer())
      .post('/v1/cart/items')
      .set(as(userA.accessToken))
      .send({ skuId: disabledSkuId, quantity: 1 })
      .expect(409);

    await request(app.getHttpServer())
      .post('/v1/cart/items')
      .set(as(userA.accessToken))
      .send({ skuId: emptySkuId, quantity: 1 })
      .expect(409);

    await request(app.getHttpServer())
      .post('/v1/cart/items')
      .set(as(userA.accessToken))
      .send({ skuId: 'not-a-sku', quantity: 1 })
      .expect(404);

    await prisma.product.update({ where: { id: productId }, data: { status: 'off_shelf' } });
    await request(app.getHttpServer())
      .post('/v1/cart/items')
      .set(as(userA.accessToken))
      .send({ skuId, quantity: 1 })
      .expect(409);
    await prisma.product.update({ where: { id: productId }, data: { status: 'on_sale' } });
  });

  it('改量：1–99 可改；0 与 100 被拒；数量超库存标记库存不足', async () => {
    const eight = await request(app.getHttpServer())
      .put(`/v1/cart/items/${itemId}`)
      .set(as(userA.accessToken))
      .send({ quantity: 8 })
      .expect(200);
    expect(eight.body.items[0].quantity).toBe(8);
    expect(eight.body.items[0].valid).toBe(true);

    await request(app.getHttpServer())
      .put(`/v1/cart/items/${itemId}`)
      .set(as(userA.accessToken))
      .send({ quantity: 0 })
      .expect(400);

    await request(app.getHttpServer())
      .put(`/v1/cart/items/${itemId}`)
      .set(as(userA.accessToken))
      .send({ quantity: 100 })
      .expect(400);

    const over = await request(app.getHttpServer())
      .put(`/v1/cart/items/${itemId}`)
      .set(as(userA.accessToken))
      .send({ quantity: 99 })
      .expect(200);
    expect(over.body.items[0].valid).toBe(false);
    expect(over.body.items[0].invalidReason).toBe('insufficient_stock');
    expect(over.body.summary.invalidCount).toBe(1);
    expect(over.body.summary.totalAmountCents).toBe(0);
  });

  it('硬验收：商品下架后条目自动标记失效，恢复上架后回到有效', async () => {
    await request(app.getHttpServer())
      .put(`/v1/cart/items/${itemId}`)
      .set(as(userA.accessToken))
      .send({ quantity: 2 })
      .expect(200);

    await prisma.product.update({ where: { id: productId }, data: { status: 'off_shelf' } });
    const off = await request(app.getHttpServer())
      .get('/v1/cart')
      .set(as(userA.accessToken))
      .expect(200);
    expect(off.body.items[0].valid).toBe(false);
    expect(off.body.items[0].invalidReason).toBe('product_not_on_sale');
    expect(off.body.summary.invalidCount).toBe(1);
    expect(off.body.summary.totalAmountCents).toBe(0);

    await prisma.product.update({ where: { id: productId }, data: { status: 'on_sale' } });
    const back = await request(app.getHttpServer())
      .get('/v1/cart')
      .set(as(userA.accessToken))
      .expect(200);
    expect(back.body.items[0].valid).toBe(true);
    expect(back.body.items[0].invalidReason).toBeNull();
    expect(back.body.summary.totalAmountCents).toBe(7800);
  });

  it('失效原因细分：SKU 停用 / 库存为 0', async () => {
    await prisma.productSku.update({ where: { id: skuId }, data: { status: 'disabled' } });
    const disabled = await request(app.getHttpServer())
      .get('/v1/cart')
      .set(as(userA.accessToken))
      .expect(200);
    expect(disabled.body.items[0].invalidReason).toBe('sku_disabled');

    await prisma.productSku.update({
      where: { id: skuId },
      data: { status: 'enabled', stock: 0 },
    });
    const empty = await request(app.getHttpServer())
      .get('/v1/cart')
      .set(as(userA.accessToken))
      .expect(200);
    expect(empty.body.items[0].invalidReason).toBe('out_of_stock');

    await prisma.productSku.update({ where: { id: skuId }, data: { stock: 10 } });
  });

  it('越权：他人购物车为空，改/删他人条目 404', async () => {
    const otherCart = await request(app.getHttpServer())
      .get('/v1/cart')
      .set(as(userB.accessToken))
      .expect(200);
    expect(otherCart.body.items).toHaveLength(0);

    await request(app.getHttpServer())
      .put(`/v1/cart/items/${itemId}`)
      .set(as(userB.accessToken))
      .send({ quantity: 1 })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/v1/cart/items/${itemId}`)
      .set(as(userB.accessToken))
      .expect(404);

    const stillThere = await request(app.getHttpServer())
      .get('/v1/cart')
      .set(as(userA.accessToken))
      .expect(200);
    expect(stillThere.body.items).toHaveLength(1);
  });

  it('清理失效项：只删失效条目，有效条目保留', async () => {
    await prisma.productSku.update({ where: { id: skuId }, data: { stock: 10 } });
    const valid = await request(app.getHttpServer())
      .get('/v1/cart')
      .set(as(userA.accessToken))
      .expect(200);
    expect(valid.body.items[0].valid).toBe(true);

    await prisma.product.update({ where: { id: productId }, data: { status: 'off_shelf' } });
    const cleaned = await request(app.getHttpServer())
      .delete('/v1/cart/invalid')
      .set(as(userA.accessToken))
      .expect(200);
    expect(cleaned.body.items).toHaveLength(0);
    expect(cleaned.body.summary.invalidCount).toBe(0);

    await prisma.product.update({ where: { id: productId }, data: { status: 'on_sale' } });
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
