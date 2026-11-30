import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';
import { complianceTextDigest } from '../src/modules/compliance/compliance.service';

const OPS_PHONE = '13988883201';
const REVIEWER_PHONE = '13988883202';
const PLAIN_PHONE = '13988883203';
const PHONES = [OPS_PHONE, REVIEWER_PHONE, PLAIN_PHONE];
const DEVICE = 'device-e2e-t32';
const CATEGORY_PREFIX = 'T32CAT';
const TAG_PREFIX = 'T32TAG';
const PRODUCT_PREFIX = 'T32E2E';

/**
 * 分类与客观属性标签（T3.2 验收）。
 *
 * 验收硬条件（DEV_PROGRESS T3.2）：提交「祛湿」标签被拒；
 * 另覆盖：分类树与防环、标签类型白名单、唯一性 409、占用删除 409、商品挂分类/标签、越权 403、审计留痕。
 */
describe('分类与客观属性标签（T3.2 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let ops: { userId: string; accessToken: string };
  let reviewer: { userId: string; accessToken: string };
  let plain: { userId: string; accessToken: string };

  let grainCategoryId = '';
  let childCategoryId = '';
  let beanTagId = '';
  let categoryTagId = '';
  let productId = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    ops = await login(OPS_PHONE);
    reviewer = await login(REVIEWER_PHONE);
    plain = await login(PLAIN_PHONE);

    await prisma.adminAssignment.create({
      data: { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
    });
    await prisma.adminAssignment.create({
      data: { userId: reviewer.userId, role: 'compliance_reviewer', grantedBy: 'bootstrap' },
    });
  });

  afterAll(async () => {
    const products = await prisma.product.findMany({
      where: { code: { startsWith: PRODUCT_PREFIX } },
      select: { id: true },
    });
    const productIds = products.map((row) => row.id);
    await prisma.productTagLink.deleteMany({ where: { productId: { in: productIds } } });
    await prisma.product.deleteMany({ where: { id: { in: productIds } } });
    await prisma.productTag.deleteMany({ where: { code: { startsWith: TAG_PREFIX } } });
    await prisma.productCategory.deleteMany({ where: { code: { startsWith: CATEGORY_PREFIX } } });
    await prisma.complianceHitLog.deleteMany({
      where: { scene: 'product_tag', textDigest: complianceTextDigest('祛湿') },
    });
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('未登录 401；无后台角色 403；合规审核无 product:write 403 且写 denied 审计', async () => {
    await request(app.getHttpServer()).get('/v1/admin/product-categories').expect(401);
    await request(app.getHttpServer()).get('/v1/admin/product-tags').expect(401);

    await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(plain.accessToken))
      .send({ code: `${TAG_PREFIX}X`, name: '赤小豆', type: 'ingredient' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(reviewer.accessToken))
      .send({ code: `${TAG_PREFIX}X`, name: '赤小豆', type: 'ingredient' })
      .expect(403);

    const denied = await prisma.auditLog.findFirst({
      where: { actorId: reviewer.userId, action: 'product.write', result: 'denied' },
    });
    expect(denied).not.toBeNull();
  });

  it('分类树：建顶级 → 建子分类 → 列表含父子关系 → 改名', async () => {
    const grain = await request(app.getHttpServer())
      .post('/v1/admin/product-categories')
      .set(as(ops.accessToken))
      .send({ code: `${CATEGORY_PREFIX}-GRAIN`, name: '谷物', sortOrder: 10 })
      .expect(201);
    grainCategoryId = grain.body.id;
    expect(grain.body.parentId).toBeNull();

    const child = await request(app.getHttpServer())
      .post('/v1/admin/product-categories')
      .set(as(ops.accessToken))
      .send({ code: `${CATEGORY_PREFIX}-MIXED`, name: '杂粮', parentId: grainCategoryId })
      .expect(201);
    childCategoryId = child.body.id;
    expect(child.body.parentId).toBe(grainCategoryId);

    const list = await request(app.getHttpServer())
      .get('/v1/admin/product-categories')
      .set(as(ops.accessToken))
      .expect(200);
    const row = (list.body.items as { id: string; parentId: string | null }[]).find(
      (item) => item.id === childCategoryId,
    );
    expect(row?.parentId).toBe(grainCategoryId);

    const renamed = await request(app.getHttpServer())
      .put(`/v1/admin/product-categories/${childCategoryId}`)
      .set(as(ops.accessToken))
      .send({ name: '杂粮豆类' })
      .expect(200);
    expect(renamed.body.name).toBe('杂粮豆类');
  });

  it('分类防环：不能挂到自己的子分类下；分类名命中功效词被拒', async () => {
    await request(app.getHttpServer())
      .put(`/v1/admin/product-categories/${grainCategoryId}`)
      .set(as(ops.accessToken))
      .send({ parentId: childCategoryId })
      .expect(400);

    const blocked = await request(app.getHttpServer())
      .post('/v1/admin/product-categories')
      .set(as(ops.accessToken))
      .send({ code: `${CATEGORY_PREFIX}-BAD`, name: '祛湿专区' })
      .expect(400);
    expect(String(blocked.body.message)).toContain('祛湿');
  });

  it('验收硬条件：提交「祛湿」标签被拒，并落合规命中日志', async () => {
    const blocked = await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(ops.accessToken))
      .send({ code: `${TAG_PREFIX}-BAD`, name: '祛湿', type: 'ingredient' })
      .expect(400);
    expect(String(blocked.body.message)).toContain('祛湿');
    expect(String(blocked.body.message)).toContain('脏腑功能/养生功效');

    const hit = await prisma.complianceHitLog.findFirst({
      where: { scene: 'product_tag', textDigest: complianceTextDigest('祛湿') },
      orderBy: { createdAt: 'desc' },
    });
    expect(hit).not.toBeNull();
    expect(hit?.ruleId).toBe('C3');
  });

  it('标签库：7 类客观属性可建；类型越界 400；编码/同类型重名 409', async () => {
    const bean = await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(ops.accessToken))
      .send({ code: `${TAG_PREFIX}-BEAN`, name: '赤小豆', type: 'ingredient' })
      .expect(201);
    beanTagId = bean.body.id;

    const grainTag = await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(ops.accessToken))
      .send({ code: `${TAG_PREFIX}-GRAIN`, name: '谷物', type: 'category', sortOrder: 1 })
      .expect(201);
    categoryTagId = grainTag.body.id;

    await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(ops.accessToken))
      .send({ code: `${TAG_PREFIX}-PROCESS`, name: '低温烘焙', type: 'process' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(ops.accessToken))
      .send({ code: `${TAG_PREFIX}-BADTYPE`, name: '代餐', type: 'efficacy' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(ops.accessToken))
      .send({ code: `${TAG_PREFIX}-BEAN`, name: '黑豆', type: 'ingredient' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/v1/admin/product-tags')
      .set(as(ops.accessToken))
      .send({ code: `${TAG_PREFIX}-BEAN2`, name: '赤小豆', type: 'ingredient' })
      .expect(409);

    const filtered = await request(app.getHttpServer())
      .get('/v1/admin/product-tags?type=ingredient')
      .set(as(ops.accessToken))
      .expect(200);
    const names = (filtered.body.items as { name: string }[]).map((item) => item.name);
    expect(names).toContain('赤小豆');
    expect(names).not.toContain('低温烘焙');
  });

  it('商品挂分类与标签：写入后可查、标签整体替换、非法 id 400', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ code: `${PRODUCT_PREFIX}-P1`, title: '赤小豆薏米茶', detail: '配料：赤小豆、薏米' })
      .expect(201);
    productId = created.body.id;
    expect(created.body.categoryId).toBeNull();
    expect(created.body.tags).toEqual([]);

    const tagged = await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}/taxonomy`)
      .set(as(ops.accessToken))
      .send({ categoryId: grainCategoryId, tagIds: [beanTagId, categoryTagId] })
      .expect(200);
    expect(tagged.body.categoryId).toBe(grainCategoryId);
    expect(tagged.body.categoryName).toBe('谷物');
    expect((tagged.body.tags as { id: string }[]).map((tag) => tag.id).sort()).toEqual(
      [beanTagId, categoryTagId].sort(),
    );

    // 整体替换：只留成分标签
    const replaced = await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}/taxonomy`)
      .set(as(ops.accessToken))
      .send({ tagIds: [beanTagId] })
      .expect(200);
    expect(replaced.body.categoryId).toBe(grainCategoryId);
    expect(replaced.body.tags).toHaveLength(1);

    // 清空标签
    const cleared = await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}/taxonomy`)
      .set(as(ops.accessToken))
      .send({ tagIds: [] })
      .expect(200);
    expect(cleared.body.tags).toEqual([]);

    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}/taxonomy`)
      .set(as(ops.accessToken))
      .send({ tagIds: ['not-a-tag-id'] })
      .expect(400);

    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}/taxonomy`)
      .set(as(ops.accessToken))
      .send({ categoryId: 'not-a-category-id' })
      .expect(400);
  });

  it('占用保护：分类有子分类/商品 409；标签已挂商品 409', async () => {
    await request(app.getHttpServer())
      .delete(`/v1/admin/product-categories/${grainCategoryId}`)
      .set(as(ops.accessToken))
      .expect(409);

    // 重新挂标签后删标签 → 409
    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}/taxonomy`)
      .set(as(ops.accessToken))
      .send({ tagIds: [beanTagId] })
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/v1/admin/product-tags/${beanTagId}`)
      .set(as(ops.accessToken))
      .expect(409);
  });

  it('写操作审计：分类/标签/商品挂标全部留痕', async () => {
    const actions = await prisma.auditLog.findMany({
      where: { actorId: ops.userId, resource: 'product', result: 'success' },
      select: { action: true },
    });
    const set = new Set(actions.map((row) => row.action));
    expect(set.has('product_category.create')).toBe(true);
    expect(set.has('product_category.update')).toBe(true);
    expect(set.has('product_tag.create')).toBe(true);
    expect(set.has('product.taxonomy.update')).toBe(true);
  });

  it('收尾：解绑后删除商品、标签、分类均成功', async () => {
    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}/taxonomy`)
      .set(as(ops.accessToken))
      .send({ tagIds: [], categoryId: null })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/v1/admin/product-tags/${beanTagId}`)
      .set(as(ops.accessToken))
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/v1/admin/product-categories/${childCategoryId}`)
      .set(as(ops.accessToken))
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/v1/admin/product-categories/${grainCategoryId}`)
      .set(as(ops.accessToken))
      .expect(200);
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
