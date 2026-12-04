import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const EDITOR_PHONE = '13988884401';
const REVIEWER_PHONE = '13988884402';
const SYSADMIN_PHONE = '13988884403';
const USER_PHONE = '13988884404';
const PLAIN_PHONE = '13988884405';
const PHONES = [EDITOR_PHONE, REVIEWER_PHONE, SYSADMIN_PHONE, USER_PHONE, PLAIN_PHONE];
const DEVICE = 'device-e2e-t4';
const PREFIX = 'T4E2E';
const BODY_TEXT =
  '本文只介绍食材来源、客观成分与日常烹饪方法，内容经编辑与审核后发布，供读者了解食品基本信息，适合作为日常饮食的参考材料。';

/**
 * 内容频道与推荐（T4.1–T4.4 验收）。
 *
 * 硬验收：未复核不得发布；关闭开关后位置不展示（四模式可全关，评测链路无商品入口）。
 * 另覆盖：合规预检、作者/审核人分权、版本留痕、前台只读、模式 3 仅食材内容挂商品、埋点驱动推荐。
 */
describe('内容频道与推荐（T4 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let editor: { userId: string; accessToken: string };
  let reviewer: { userId: string; accessToken: string };
  let sysadmin: { userId: string; accessToken: string };
  let user: { userId: string; accessToken: string };
  let plain: { userId: string; accessToken: string };

  let productId = '';
  let skuId = '';
  let contentId = '';
  let ingredientContentId = '';
  let constitutionContentId = '';
  const contentIds: string[] = [];

  const base = (title: string, category = 'constitution') => ({
    category,
    title: `${PREFIX}${title}`,
    summary: `${PREFIX}客观介绍食材来源与成分的科普内容`,
    body: BODY_TEXT,
  });

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    editor = await login(EDITOR_PHONE);
    reviewer = await login(REVIEWER_PHONE);
    sysadmin = await login(SYSADMIN_PHONE);
    user = await login(USER_PHONE);
    plain = await login(PLAIN_PHONE);

    await prisma.adminAssignment.createMany({
      data: [
        { userId: editor.userId, role: 'content_editor', grantedBy: 'bootstrap' },
        { userId: reviewer.userId, role: 'compliance_reviewer', grantedBy: 'bootstrap' },
        { userId: sysadmin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
      ],
    });

    const product = await prisma.product.create({
      data: { code: `${PREFIX}-P`, title: '赤小豆薏米茶', status: 'on_sale' },
    });
    productId = product.id;
    const sku = await prisma.productSku.create({
      data: { productId, spec: '250g/袋', priceCents: 3900, stock: 20, status: 'enabled' },
    });
    skuId = sku.id;
  });

  afterAll(async () => {
    await prisma.trackingEvent.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.content.deleteMany({ where: { id: { in: contentIds } } });
    await prisma.productSku.deleteMany({ where: { id: skuId } });
    await prisma.product.deleteMany({ where: { id: productId } });
    const defaults: Record<string, boolean> = {
      mode1_report_ingredient_entry: false,
      mode2_report_inline_links: false,
      mode3_content_goods: true,
      mode4_home_guess_you_like: true,
    };
    for (const [key, enabled] of Object.entries(defaults)) {
      await prisma.featureSwitch.updateMany({ where: { key }, data: { enabled } });
    }
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('未登录 401，无后台角色 403；内容栏目可读', async () => {
    await request(app.getHttpServer()).post('/v1/admin/contents').send(base('越权')).expect(401);
    await request(app.getHttpServer())
      .post('/v1/admin/contents')
      .set(as(plain.accessToken))
      .send(base('越权'))
      .expect(403);

    const categories = await request(app.getHttpServer()).get('/v1/content-categories').expect(200);
    expect(categories.body.map((row: { value: string }) => row.value)).toContain('ingredient');
  });

  it('合规预检：含功效词被拦 400 并留痕', async () => {
    const bad = base('违规标题');
    bad.title = `${PREFIX}祛湿效果科普`;
    const res = await request(app.getHttpServer())
      .post('/v1/admin/contents')
      .set(as(editor.accessToken))
      .send(bad)
      .expect(400);
    expect(res.body.message).toContain('祛湿');

    const hits = await prisma.complianceHitLog.findMany({
      where: { scene: 'content', subjectType: 'content', actorId: editor.userId, field: 'title' },
    });
    expect(hits.length).toBeGreaterThan(0);
  });

  it('未复核不得发布；复核与发布分权，版本留痕', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/admin/contents')
      .set(as(editor.accessToken))
      .send(base('常规科普'))
      .expect(200);
    contentId = created.body.id;
    contentIds.push(contentId);
    expect(created.body.status).toBe('draft');

    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${contentId}/publish`)
      .set(as(editor.accessToken))
      .expect(409);

    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${contentId}/submit`)
      .set(as(editor.accessToken))
      .expect(200);

    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${contentId}/publish`)
      .set(as(editor.accessToken))
      .expect(409);

    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${contentId}/review`)
      .set(as(editor.accessToken))
      .send({ action: 'approve' })
      .expect(403);

    const reviewed = await request(app.getHttpServer())
      .post(`/v1/admin/contents/${contentId}/review`)
      .set(as(reviewer.accessToken))
      .send({ action: 'approve' })
      .expect(200);
    expect(reviewed.body.status).toBe('review');

    const published = await request(app.getHttpServer())
      .post(`/v1/admin/contents/${contentId}/publish`)
      .set(as(editor.accessToken))
      .expect(200);
    expect(published.body.status).toBe('published');
    expect(published.body.version).toBe(2);

    const versions = await request(app.getHttpServer())
      .get(`/v1/admin/contents/${contentId}/versions`)
      .set(as(editor.accessToken))
      .expect(200);
    expect(versions.body.total).toBe(3);
    expect(versions.body.items.some((row: { note: string }) => row.note === '发布')).toBe(true);
  });

  it('内容前台：分页与栏目筛选正确，草稿详情 404', async () => {
    const list = await request(app.getHttpServer())
      .get('/v1/contents?category=constitution&limit=20')
      .expect(200);
    expect(list.body.items.some((row: { id: string }) => row.id === contentId)).toBe(true);

    const detail = await request(app.getHttpServer()).get(`/v1/contents/${contentId}`).expect(200);
    expect(detail.body.title).toContain(PREFIX);
    expect(detail.body.productLinks).toBeUndefined();

    const draft = await request(app.getHttpServer())
      .post('/v1/admin/contents')
      .set(as(editor.accessToken))
      .send(base('未发布内容'))
      .expect(200);
    contentIds.push(draft.body.id);
    await request(app.getHttpServer()).get(`/v1/contents/${draft.body.id}`).expect(404);
  });

  it('模式 3：仅食材科普内容可挂商品，卡片只给名/规格/价格', async () => {
    const constitution = await request(app.getHttpServer())
      .post('/v1/admin/contents')
      .set(as(editor.accessToken))
      .send(base('体质栏目'))
      .expect(200);
    constitutionContentId = constitution.body.id;
    contentIds.push(constitutionContentId);
    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${constitutionContentId}/products`)
      .set(as(editor.accessToken))
      .send({ productId })
      .expect(409);

    const ingredient = await request(app.getHttpServer())
      .post('/v1/admin/contents')
      .set(as(editor.accessToken))
      .send(base('食材栏目', 'ingredient'))
      .expect(200);
    ingredientContentId = ingredient.body.id;
    contentIds.push(ingredientContentId);
    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${ingredientContentId}/submit`)
      .set(as(editor.accessToken))
      .expect(200);
    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${ingredientContentId}/review`)
      .set(as(reviewer.accessToken))
      .send({ action: 'approve' })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${ingredientContentId}/publish`)
      .set(as(editor.accessToken))
      .expect(200);

    await request(app.getHttpServer())
      .post(`/v1/admin/contents/${ingredientContentId}/products`)
      .set(as(editor.accessToken))
      .send({ productId })
      .expect(200);

    const rec = await request(app.getHttpServer())
      .get(`/v1/recommendations?scene=content&contentId=${ingredientContentId}`)
      .set(as(user.accessToken))
      .expect(200);
    expect(rec.body.items).toHaveLength(1);
    expect(rec.body.items[0].title).toBe('赤小豆薏米茶');
    expect(rec.body.items[0].priceCents).toBe(3900);

    const noGoods = await request(app.getHttpServer())
      .get(`/v1/recommendations?scene=content&contentId=${contentId}`)
      .set(as(user.accessToken))
      .expect(200);
    expect(noGoods.body.items).toHaveLength(0);
  });

  it('埋点驱动的猜你喜欢：浏览商品后优先出现该商品', async () => {
    await request(app.getHttpServer())
      .post('/v1/events')
      .set(as(user.accessToken))
      .set('x-client', 'android')
      .send({ eventType: 'view', targetType: 'product', targetId: productId })
      .expect(201);

    const rec = await request(app.getHttpServer())
      .get('/v1/recommendations?scene=home')
      .set(as(user.accessToken))
      .expect(200);
    expect(rec.body.items[0]?.productId).toBe(productId);

    const events = await prisma.trackingEvent.count({
      where: { userId: user.userId, eventType: 'view', targetId: productId },
    });
    expect(events).toBe(1);
  });

  it('四模式可全关：评测链路无商品入口与文字入口', async () => {
    const keys = [
      'mode1_report_ingredient_entry',
      'mode2_report_inline_links',
      'mode3_content_goods',
      'mode4_home_guess_you_like',
    ];
    for (const key of keys) {
      await request(app.getHttpServer())
        .put(`/v1/admin/feature-switches/${key}`)
        .set(as(sysadmin.accessToken))
        .send({ enabled: false })
        .expect(200);
    }

    const report = await request(app.getHttpServer())
      .get('/v1/recommendations?scene=report')
      .set(as(user.accessToken))
      .expect(200);
    expect(report.body.items).toHaveLength(0);
    expect(report.body.ingredientListEntry).toBe(false);

    const home = await request(app.getHttpServer())
      .get('/v1/recommendations?scene=home')
      .set(as(user.accessToken))
      .expect(200);
    expect(home.body.items).toHaveLength(0);

    const content = await request(app.getHttpServer())
      .get(`/v1/recommendations?scene=content&contentId=${ingredientContentId}`)
      .set(as(user.accessToken))
      .expect(200);
    expect(content.body.items).toHaveLength(0);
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
