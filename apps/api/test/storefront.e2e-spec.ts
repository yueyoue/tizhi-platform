import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const PREFIX = 'T311A';

/**
 * 前台商品浏览接口（T3.11-A 验收）。
 *
 * 覆盖：只暴露在售商品与启用 SKU；草稿/下架/无可售 SKU 不可见；
 * 分类/标签/关键字筛选；分类与标签只返回启用项；公开只读无需登录。
 */
describe('前台商品浏览（T3.11-A）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  let enabledCategoryId = '';
  let disabledCategoryId = '';
  let tagBeanId = '';
  let tagProcessId = '';
  let disabledTagId = '';
  let productSaleId = '';
  let productDraftId = '';
  let productOffId = '';
  let productNoSkuId = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();

    const category = await prisma.productCategory.create({
      data: { code: `${PREFIX}-CAT-ON`, name: '谷物', sortOrder: 1, enabled: true },
    });
    enabledCategoryId = category.id;
    const disabledCategory = await prisma.productCategory.create({
      data: { code: `${PREFIX}-CAT-OFF`, name: '停用分类', enabled: false },
    });
    disabledCategoryId = disabledCategory.id;

    const bean = await prisma.productTag.create({
      data: { code: `${PREFIX}-TAG-BEAN`, name: '赤小豆', type: 'ingredient', enabled: true },
    });
    tagBeanId = bean.id;
    const process = await prisma.productTag.create({
      data: { code: `${PREFIX}-TAG-PROC`, name: '低温烘焙', type: 'process', enabled: true },
    });
    tagProcessId = process.id;
    const disabledTag = await prisma.productTag.create({
      data: { code: `${PREFIX}-TAG-OFF`, name: '黑豆', type: 'ingredient', enabled: false },
    });
    disabledTagId = disabledTag.id;

    const sale = await prisma.product.create({
      data: {
        code: `${PREFIX}-P-SALE`,
        title: '赤小豆薏米茶',
        sellingPoint: '低温烘焙 独立小袋',
        status: 'on_sale',
        categoryId: enabledCategoryId,
        attributes: { ingredients: '赤小豆、薏米' },
        skus: {
          create: [
            { spec: '250g/袋', priceCents: 3900, stock: 5 },
            { spec: '500g/袋', priceCents: 9900, stock: 3, status: 'disabled' },
          ],
        },
        tagLinks: {
          create: [{ tagId: tagBeanId }, { tagId: tagProcessId }],
        },
      },
    });
    productSaleId = sale.id;

    const draft = await prisma.product.create({
      data: {
        code: `${PREFIX}-P-DRAFT`,
        title: '草稿商品',
        status: 'draft',
        skus: { create: [{ spec: '100g/袋', priceCents: 1900, stock: 1 }] },
      },
    });
    productDraftId = draft.id;

    const off = await prisma.product.create({
      data: {
        code: `${PREFIX}-P-OFF`,
        title: '下架商品',
        status: 'off_shelf',
        skus: { create: [{ spec: '100g/袋', priceCents: 1900, stock: 1 }] },
      },
    });
    productOffId = off.id;

    const noSku = await prisma.product.create({
      data: {
        code: `${PREFIX}-P-NOSKU`,
        title: '无在售规格',
        status: 'on_sale',
        skus: { create: [{ spec: '100g/袋', priceCents: 1900, stock: 1, status: 'disabled' }] },
      },
    });
    productNoSkuId = noSku.id;
  });

  afterAll(async () => {
    await prisma.productTagLink.deleteMany({
      where: { productId: { in: [productSaleId, productDraftId, productOffId, productNoSkuId] } },
    });
    await prisma.productSku.deleteMany({
      where: { productId: { in: [productSaleId, productDraftId, productOffId, productNoSkuId] } },
    });
    await prisma.product.deleteMany({
      where: { id: { in: [productSaleId, productDraftId, productOffId, productNoSkuId] } },
    });
    await prisma.productTag.deleteMany({
      where: { id: { in: [tagBeanId, tagProcessId, disabledTagId] } },
    });
    await prisma.productCategory.deleteMany({
      where: { id: { in: [enabledCategoryId, disabledCategoryId] } },
    });
    await prisma.$disconnect();
    await app.close();
  });

  it('列表只返回在售且有启用 SKU 的商品，价格取可售 SKU 区间', async () => {
    const res = await request(app.getHttpServer()).get('/v1/products').expect(200);
    expect(res.body.total).toBe(1);
    expect(res.body.items).toHaveLength(1);
    const item = res.body.items[0];
    expect(item.id).toBe(productSaleId);
    expect(item.minPriceCents).toBe(3900);
    expect(item.maxPriceCents).toBe(3900);
    expect(item.imageUrl).toBeNull();
    expect(item.categoryName).toBe('谷物');
    expect((item.tags as { name: string }[]).map((tag) => tag.name).sort()).toEqual([
      '低温烘焙',
      '赤小豆',
    ]);
  });

  it('筛选：关键字、分类、标签都只命中在售商品', async () => {
    const byKeyword = await request(app.getHttpServer())
      .get('/v1/products?keyword=赤小豆')
      .expect(200);
    expect(byKeyword.body.total).toBe(1);

    const byCategory = await request(app.getHttpServer())
      .get(`/v1/products?categoryId=${enabledCategoryId}`)
      .expect(200);
    expect(byCategory.body.total).toBe(1);

    const byTag = await request(app.getHttpServer())
      .get(`/v1/products?tagId=${tagBeanId}`)
      .expect(200);
    expect(byTag.body.total).toBe(1);

    const byDisabledTag = await request(app.getHttpServer())
      .get(`/v1/products?tagId=${disabledTagId}`)
      .expect(200);
    expect(byDisabledTag.body.total).toBe(0);

    const none = await request(app.getHttpServer())
      .get('/v1/products?keyword=不存在的商品')
      .expect(200);
    expect(none.body.total).toBe(0);
  });

  it('详情：只给启用 SKU 与签名图片字段；草稿/下架/无可售 SKU 均 404', async () => {
    const detail = await request(app.getHttpServer())
      .get(`/v1/products/${productSaleId}`)
      .expect(200);
    expect(detail.body.title).toBe('赤小豆薏米茶');
    expect(detail.body.skus).toHaveLength(1);
    expect(detail.body.skus[0].priceCents).toBe(3900);
    expect(detail.body.attributes.ingredients).toContain('赤小豆');
    expect(detail.body.images).toEqual([]);

    await request(app.getHttpServer()).get(`/v1/products/${productDraftId}`).expect(404);
    await request(app.getHttpServer()).get(`/v1/products/${productOffId}`).expect(404);
    await request(app.getHttpServer()).get(`/v1/products/${productNoSkuId}`).expect(404);
  });

  it('分类与标签只返回启用项，标签支持 type 过滤', async () => {
    const categories = await request(app.getHttpServer()).get('/v1/categories').expect(200);
    const names = (categories.body.items as { name: string }[]).map((item) => item.name);
    expect(names).toContain('谷物');
    expect(names).not.toContain('停用分类');

    const ingredient = await request(app.getHttpServer())
      .get('/v1/tags?type=ingredient')
      .expect(200);
    const ingredientNames = (ingredient.body.items as { name: string }[]).map((item) => item.name);
    expect(ingredientNames).toContain('赤小豆');
    expect(ingredientNames).not.toContain('黑豆');

    const all = await request(app.getHttpServer()).get('/v1/tags').expect(200);
    const allNames = (all.body.items as { name: string }[]).map((item) => item.name);
    expect(allNames).toContain('低温烘焙');
  });
});
