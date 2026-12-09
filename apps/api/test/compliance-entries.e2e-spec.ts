import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import type { ComplianceScene } from '@tizhi/shared';
import { createHash } from 'node:crypto';
import request from 'supertest';

import { createApp } from '../src/app';

const OPS_PHONE = '13955550001';
const EDITOR_PHONE = '13955550002';
const CS_PHONE = '13955550003';
const PLAIN_PHONE = '13955550004';
const PHONES = [OPS_PHONE, EDITOR_PHONE, CS_PHONE, PLAIN_PHONE];
const DEVICE = 'device-e2e-t51';
const PREFIX = `T51${Date.now()}`;

/**
 * T5.1 六入口命中拦截汇总（AI 入口由 ai-gateway.e2e-spec 单独验证）。
 * 每个入口都是真实写路径：命中即 400，且按统一场景写 append-only 命中日志。
 */
describe('六入口合规校验接入（T5.1 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let startedAt: Date;
  const createdUserIds: string[] = [];
  const createdProductIds: string[] = [];
  const createdContentIds: string[] = [];
  const blockedDigests: string[] = [];
  let reviewId = '';
  let orderId = '';
  let ops: { userId: string; accessToken: string };
  let editor: { userId: string; accessToken: string };
  let cs: { userId: string; accessToken: string };
  let plain: { userId: string; accessToken: string };

  beforeAll(async () => {
    startedAt = new Date(Date.now() - 60_000);
    app = await createApp();
    prisma = new PrismaClient();
    ops = await login(OPS_PHONE);
    editor = await login(EDITOR_PHONE);
    cs = await login(CS_PHONE);
    plain = await login(PLAIN_PHONE);
    await prisma.adminAssignment.createMany({
      data: [
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
        { userId: editor.userId, role: 'content_editor', grantedBy: 'bootstrap' },
        { userId: cs.userId, role: 'platform_cs', grantedBy: 'bootstrap' },
      ],
    });
  });

  afterAll(async () => {
    const subjectIds = [
      ...createdProductIds,
      ...createdContentIds,
      `${PREFIX}-cs`,
      `${PREFIX}-cs-ok`,
      reviewId,
    ];
    await prisma.complianceHitLog.deleteMany({
      where: { OR: [{ subjectId: { in: subjectIds } }, { textDigest: { in: blockedDigests } }] },
    });
    await prisma.review.deleteMany({ where: { id: reviewId } });
    await prisma.order.deleteMany({ where: { id: orderId } });
    await prisma.content.deleteMany({ where: { id: { in: createdContentIds } } });
    await prisma.productSku.deleteMany({ where: { productId: { in: createdProductIds } } });
    await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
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

  /** 命中记录不存原文，用同一份 sha256 指纹精确清理本用例产生的行（不动并行用例数据） */
  function digest(text: string): string {
    const value = createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 32);
    blockedDigests.push(value);
    return value;
  }

  async function hit(scene: string, term: string, subjectId?: string) {
    return prisma.complianceHitLog.findFirst({
      where: {
        scene: scene as ComplianceScene,
        term,
        createdAt: { gte: startedAt },
        ...(subjectId ? { subjectId } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  it('商品入口：标题/卖点/详情/规格标签任一命中即 400，按场景留痕', async () => {
    const base = { code: `${PREFIX}-p`, attributes: {} };
    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ ...base, title: '赤小豆薏米祛湿茶' })
      .expect(400);
    digest('赤小豆薏米祛湿茶');
    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ ...base, title: '赤小豆薏米茶', sellingPoint: '改善睡眠、增强免疫力' })
      .expect(400);
    digest('改善睡眠、增强免疫力');
    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ ...base, title: '赤小豆薏米茶', detail: '长期服用可治疗脾虚。' })
      .expect(400);
    digest('长期服用可治疗脾虚。');
    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ ...base, title: '赤小豆薏米茶', attributes: { origin: '祛湿' } })
      .expect(400);
    digest('祛湿');

    expect(await hit('product_title', '祛湿')).not.toBeNull();
    expect(await hit('product_selling_point', '增强免疫力')).not.toBeNull();
    expect(await hit('product_detail', '治疗')).not.toBeNull();
    expect(await hit('product_tag', '祛湿')).not.toBeNull();
  });

  it('推荐语入口：推荐卡片文案来源（商品卖点）命中即拒，合法文案可保存', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ code: `${PREFIX}-r`, title: '茯苓山药粉', sellingPoint: '调理体质' })
      .expect(400);
    digest('调理体质');
    expect(await hit('product_selling_point', '调理')).not.toBeNull();

    const created = await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ code: `${PREFIX}-r`, title: '茯苓山药粉', sellingPoint: '配料干净，独立小袋' })
      .expect(201);
    createdProductIds.push(created.body.id as string);
  });

  it('内容入口：标题命中即 400，按 content 场景留痕', async () => {
    const body =
      '梅雨季食材选择应以常见食材为主，本文仅介绍成分与家常做法，不涉及任何疾病判断。全文只讨论食材来源、储存方式与烹饪步骤，供读者自行参考。';
    await request(app.getHttpServer())
      .post('/v1/admin/contents')
      .set(as(editor.accessToken))
      .send({
        category: 'ingredient',
        title: '这样吃三个月祛湿成功',
        summary: '梅雨季饮食：常见祛湿食材的成分与做法介绍',
        body,
      })
      .expect(400);
    digest('这样吃三个月祛湿成功');
    expect(await hit('content', '祛湿')).not.toBeNull();
  });

  it('评价入口：商家回复命中即 400，按 review_reply 场景留痕', async () => {
    const order = await prisma.order.create({
      data: {
        orderNo: `${PREFIX}-o`,
        userId: plain.userId,
        totalAmountCents: 1000,
        receiverName: '测试用户',
        receiverPhone: PLAIN_PHONE,
        receiverAddress: '测试地址',
      },
    });
    orderId = order.id;
    const review = await prisma.review.create({
      data: {
        reviewNo: `${PREFIX}-v`,
        orderId: order.id,
        userId: plain.userId,
        productId: `${PREFIX}-product`,
        productTitle: '茯苓山药粉',
        rating: 5,
        content: '包装完好，食用方便',
      },
    });
    reviewId = review.id;

    await request(app.getHttpServer())
      .post(`/v1/admin/reviews/${review.id}/reply`)
      .set(as(ops.accessToken))
      .send({ reply: '坚持吃祛湿效果更好' })
      .expect(400);
    digest('坚持吃祛湿效果更好');
    const logged = await hit('review_reply', '祛湿', review.id);
    expect(logged).not.toBeNull();
    expect(logged?.subjectType).toBe('review');
  });

  it('客服入口：命中 400 且审计留痕，放行文案 200，越权 403', async () => {
    await request(app.getHttpServer())
      .post('/v1/compliance/cs-reply')
      .set(as(plain.accessToken))
      .send({ text: '这款的配料是山药、茯苓' })
      .expect(403);

    const blocked = await request(app.getHttpServer())
      .post('/v1/compliance/cs-reply')
      .set(as(cs.accessToken))
      .send({ text: '这个对您的脾胃虚寒很对症', subjectId: `${PREFIX}-cs` })
      .expect(400);
    digest('这个对您的脾胃虚寒很对症');
    expect(blocked.body.message).toContain('客服话术命中禁用词');
    const logged = await hit('cs_reply', '脾胃虚寒', `${PREFIX}-cs`);
    expect(logged).not.toBeNull();
    expect(logged?.subjectType).toBe('cs_reply');
    expect(logged?.actorId).toBe(cs.userId);
    const deniedAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: cs.userId,
        action: 'compliance.cs_reply.check',
        resourceId: `${PREFIX}-cs`,
        result: 'denied',
      },
    });
    expect(deniedAudit).not.toBeNull();

    const passed = await request(app.getHttpServer())
      .post('/v1/compliance/cs-reply')
      .set(as(cs.accessToken))
      .send({ text: '这款的配料是山药、茯苓，规格 300g', subjectId: `${PREFIX}-cs-ok` })
      .expect(200);
    expect(passed.body.verdict).toBe('pass');
    expect(passed.body.scene).toBe('cs_reply');
    const okAudit = await prisma.auditLog.findFirst({
      where: {
        actorId: cs.userId,
        action: 'compliance.cs_reply.check',
        resourceId: `${PREFIX}-cs-ok`,
        result: 'success',
      },
    });
    expect(okAudit).not.toBeNull();
  });
});
