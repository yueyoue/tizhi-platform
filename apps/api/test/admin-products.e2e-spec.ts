import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const OPS_PHONE = '13988883001';
const REVIEWER_PHONE = '13988883002';
const PLAIN_PHONE = '13988883003';
const PHONES = [OPS_PHONE, REVIEWER_PHONE, PLAIN_PHONE];
const DEVICE = 'device-e2e-t31';
const CODE_PREFIX = 'T31E2E';

/** 合法 PNG 魔数（应用只做魔数/类型/大小校验，不做解码） */
const PNG_BYTES = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(64),
]);

/**
 * 商品与 SKU（T3.1 验收 + P3 安全清单）。
 * 上传用例依赖对象存储（CI api 作业的 silo 服务；本地用 ops/docker-compose.yml 的 minio）。
 */
describe('商品与 SKU 后台管理（T3.1 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let ops: { userId: string; accessToken: string };
  let reviewer: { userId: string; accessToken: string };
  let plain: { userId: string; accessToken: string };
  let productId = '';
  let skuId = '';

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
      where: { code: { startsWith: CODE_PREFIX } },
      select: { id: true },
    });
    const ids = products.map((row) => row.id);
    await prisma.productSku.deleteMany({ where: { productId: { in: ids } } });
    await prisma.product.deleteMany({ where: { id: { in: ids } } });
    await prisma.complianceHitLog.deleteMany({ where: { subjectId: { in: ids } } });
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
    await request(app.getHttpServer()).get('/v1/admin/products').expect(401);

    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(plain.accessToken))
      .send({ code: `${CODE_PREFIX}X`, title: 'x' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(reviewer.accessToken))
      .send({ code: `${CODE_PREFIX}X`, title: 'x' })
      .expect(403);

    const denied = await prisma.auditLog.findFirst({
      where: { actorId: reviewer.userId, action: 'product.write', result: 'denied' },
    });
    expect(denied).not.toBeNull();
  });

  it('CRUD 全流程：创建 → 详情 → 更新 → 列表可检索', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({
        code: `${CODE_PREFIX}01`,
        title: '茯苓山药粉',
        sellingPoint: '配料干净，独立小袋',
        detail: '净含量 500g，低温烘焙工艺。',
        attributes: { net_weight: '500g', origin: '安徽' },
      })
      .expect(201);
    productId = created.body.id as string;
    expect(created.body.status).toBe('draft');
    expect(created.body.skus).toEqual([]);

    const detail = await request(app.getHttpServer())
      .get(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(detail.body.code).toBe(`${CODE_PREFIX}01`);

    const updated = await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .send({ sellingPoint: '配料干净，现磨现发' })
      .expect(200);
    expect(updated.body.sellingPoint).toBe('配料干净，现磨现发');

    const list = await request(app.getHttpServer())
      .get(`/v1/admin/products?keyword=${CODE_PREFIX}01`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0].id).toBe(productId);
  });

  it('货号唯一：重复创建 409', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ code: `${CODE_PREFIX}01`, title: '重复货号' })
      .expect(409);
  });

  it('S5 合规引擎：标题含「患者」被拒；属性值含「改善睡眠」被拒；命中留痕', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set(as(ops.accessToken))
      .send({ code: `${CODE_PREFIX}BAD1`, title: '适合患者长期服用' })
      .expect(400);

    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .send({ attributes: { usage: '改善睡眠' } })
      .expect(400);

    const hits = await prisma.complianceHitLog.findMany({
      where: { subjectType: 'product' },
    });
    expect(hits.length).toBeGreaterThan(0);
  });

  it('属性键白名单：非白名单键 400', async () => {
    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .send({ attributes: { efficacy: '随便写' } })
      .expect(400);
  });

  it('SKU：组合唯一性 409；负价格 400；上架需启用 SKU', async () => {
    // 无 SKU 上架被拒
    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .send({ status: 'on_sale' })
      .expect(400);

    const created = await request(app.getHttpServer())
      .post(`/v1/admin/products/${productId}/skus`)
      .set(as(ops.accessToken))
      .send({ spec: '500g/罐', priceCents: 3900, stock: 10 })
      .expect(201);
    skuId = created.body.skus[0].id as string;

    // SKU 组合唯一性（安全清单 S3 侧：服务端唯一约束兜底）
    await request(app.getHttpServer())
      .post(`/v1/admin/products/${productId}/skus`)
      .set(as(ops.accessToken))
      .send({ spec: '500g/罐', priceCents: 100 })
      .expect(409);

    // 金额服务端校验（S1）
    await request(app.getHttpServer())
      .post(`/v1/admin/products/${productId}/skus`)
      .set(as(ops.accessToken))
      .send({ spec: '250g/袋', priceCents: -1 })
      .expect(400);

    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .send({ status: 'on_sale' })
      .expect(200);
  });

  it('SKU 更新与删除；在售商品不可删（先下架再删）', async () => {
    const updated = await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}/skus/${skuId}`)
      .set(as(ops.accessToken))
      .send({ priceCents: 4200, stock: 8 })
      .expect(200);
    expect(updated.body.skus[0].priceCents).toBe(4200);

    await request(app.getHttpServer())
      .delete(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .expect(409);

    await request(app.getHttpServer())
      .put(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .send({ status: 'off_shelf' })
      .expect(200);
  });

  it('S6 图片上传：魔数校验 / 类型白名单 / 5MB 上限 / 私有桶签名 URL', async () => {
    const ok = await request(app.getHttpServer())
      .post(`/v1/admin/products/${productId}/images`)
      .set(as(ops.accessToken))
      .send({
        filename: 'main.png',
        contentType: 'image/png',
        dataBase64: PNG_BYTES.toString('base64'),
      })
      .expect(201);
    expect(ok.body.key).toMatch(/^products\//);
    // 签名 URL：MinIO 预签名含 X-Amz-* 查询参数，不走公开读
    expect(ok.body.url).toContain('X-Amz-');
    expect(ok.body.size).toBe(PNG_BYTES.length);

    // 伪造 Content-Type：声明 png、内容是可执行文件 → 魔数拦截
    await request(app.getHttpServer())
      .post(`/v1/admin/products/${productId}/images`)
      .set(as(ops.accessToken))
      .send({
        filename: 'evil.png',
        contentType: 'image/png',
        dataBase64: Buffer.from('MZ-fake-image').toString('base64'),
      })
      .expect(400);

    // 白名单外类型
    await request(app.getHttpServer())
      .post(`/v1/admin/products/${productId}/images`)
      .set(as(ops.accessToken))
      .send({
        filename: 'x.svg',
        contentType: 'image/svg+xml',
        dataBase64: PNG_BYTES.toString('base64'),
      })
      .expect(400);

    // 超过 5MB
    const oversize = Buffer.concat([PNG_BYTES, Buffer.alloc(5 * 1024 * 1024)]);
    await request(app.getHttpServer())
      .post(`/v1/admin/products/${productId}/images`)
      .set(as(ops.accessToken))
      .send({
        filename: 'big.png',
        contentType: 'image/png',
        dataBase64: oversize.toString('base64'),
      })
      .expect(400);

    const detail = await request(app.getHttpServer())
      .get(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(detail.body.images).toHaveLength(1);

    // 删除图片
    const key = detail.body.images[0].key as string;
    const after = await request(app.getHttpServer())
      .delete(`/v1/admin/products/${productId}/images?key=${encodeURIComponent(key)}`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(after.body.images).toHaveLength(0);
  });

  it('写操作审计：product.create / sku.update / image.upload 均留痕', async () => {
    const actions = await prisma.auditLog.findMany({
      where: { actorId: ops.userId, resource: 'product', result: 'success' },
      select: { action: true },
    });
    const set = new Set(actions.map((row) => row.action));
    expect(set.has('product.create')).toBe(true);
    expect(set.has('product.update')).toBe(true);
    expect(set.has('product.sku.create')).toBe(true);
    expect(set.has('product.sku.update')).toBe(true);
    expect(set.has('product.image.upload')).toBe(true);
    expect(set.has('product.image.delete')).toBe(true);
  });

  it('收尾：SKU 删除 + 商品删除（非在售）', async () => {
    await request(app.getHttpServer())
      .delete(`/v1/admin/products/${productId}/skus/${skuId}`)
      .set(as(ops.accessToken))
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .expect(200);
    const gone = await request(app.getHttpServer())
      .get(`/v1/admin/products/${productId}`)
      .set(as(ops.accessToken))
      .expect(404);
    expect(gone.body.code).toBe('NOT_FOUND');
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
