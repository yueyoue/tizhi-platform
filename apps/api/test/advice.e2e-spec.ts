import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const ADMIN_PHONE = '13988880001';
const OPS_PHONE = '13988880002';
const PHONES = [ADMIN_PHONE, OPS_PHONE];
const DEVICE = 'device-e2e-t25';
const DRAFT_VERSION = '0.2.0-test';

describe('建议条目库（T2.5 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let admin: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    admin = await login(ADMIN_PHONE);
    ops = await login(OPS_PHONE);

    await prisma.adminAssignment.create({
      data: { userId: admin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
    });
    await prisma.adminAssignment.create({
      data: { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
    });
  });

  afterAll(async () => {
    // 清掉用例里创建的 draft/发布版本（cascade 删除条目），避免污染后续 run
    await prisma.adviceVersion.deleteMany({ where: { version: DRAFT_VERSION } });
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

  function draftBody(overrides: Record<string, unknown> = {}) {
    return {
      version: DRAFT_VERSION,
      entryCode: 'diet_test_01',
      partition: 'diet',
      title: '可适量选择山药',
      body: '可适量选择山药、莲子等常见食材，做法清淡',
      foodCodes: ['yam', 'lotus_seed'],
      ...overrides,
    };
  }

  it('公开四分区：固定顺序、饮食条目带白名单食材名', async () => {
    const res = await request(app.getHttpServer()).get('/v1/advice/current').expect(200);
    expect(res.body.version).toBe('0.1.0');

    const partitions = res.body.partitions as Array<{
      partition: string;
      label: string;
      entries: Array<{
        entryCode: string;
        foods: Array<{ code: string; name: string }>;
        title: string;
      }>;
    }>;
    expect(partitions.map((item) => item.partition)).toEqual([
      'diet',
      'routine',
      'exercise',
      'emotion',
    ]);
    expect(partitions.map((item) => item.label)).toEqual([
      '饮食建议',
      '起居建议',
      '运动建议',
      '情志建议',
    ]);

    const diet = partitions.find((item) => item.partition === 'diet');
    expect(diet?.entries.length).toBeGreaterThanOrEqual(1);
    expect(diet?.entries[0].foods.length).toBeGreaterThanOrEqual(1);
    expect(diet?.entries[0].foods[0].name.length).toBeGreaterThan(0);
  });

  it('dimension 过滤只保留通用+适配条目；非法枚举 400', async () => {
    const all = await request(app.getHttpServer()).get('/v1/advice/current').expect(200);
    const filtered = await request(app.getHttpServer())
      .get('/v1/advice/current?dimension=qixu')
      .expect(200);

    const count = (body: { partitions: Array<{ entries: unknown[] }> }) =>
      body.partitions.reduce((sum, item) => sum + item.entries.length, 0);
    expect(count(filtered.body)).toBeLessThanOrEqual(count(all.body));

    await request(app.getHttpServer()).get('/v1/advice/current?dimension=unknown').expect(400);
  });

  it('食材白名单目录可读（含山药/莲子等）', async () => {
    const res = await request(app.getHttpServer()).get('/v1/advice/foods').expect(200);
    const names = (res.body.items as Array<{ name: string }>).map((item) => item.name);
    expect(names).toContain('山药');
    expect(names).toContain('莲子');
    expect(res.body.items.length).toBeGreaterThanOrEqual(12);
  });

  it('后台：运营无权读写建议库；未登录 401', async () => {
    await request(app.getHttpServer()).get('/v1/admin/advice/versions').expect(401);
    await request(app.getHttpServer())
      .get('/v1/admin/advice/versions')
      .set(as(ops.accessToken))
      .expect(403);
    await request(app.getHttpServer())
      .post('/v1/admin/advice/entries')
      .set(as(ops.accessToken))
      .send(draftBody())
      .expect(403);
  });

  it('新建 draft 版本后：目录外食材 / 非饮食带食材 / 非法分区 / 剂量与链接文案 一律 400', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/advice/versions')
      .set(as(admin.accessToken))
      .send({ version: DRAFT_VERSION, note: 'e2e draft' })
      .expect(201);

    const unknownFood = await request(app.getHttpServer())
      .post('/v1/admin/advice/entries')
      .set(as(admin.accessToken))
      .send(draftBody({ foodCodes: ['not_in_catalog'] }))
      .expect(400);
    expect(String(unknownFood.body.message)).toContain('白名单');

    await request(app.getHttpServer())
      .post('/v1/admin/advice/entries')
      .set(as(admin.accessToken))
      .send(draftBody({ entryCode: 'routine_test_01', partition: 'routine', foodCodes: ['yam'] }))
      .expect(400);

    await request(app.getHttpServer())
      .post('/v1/admin/advice/entries')
      .set(as(admin.accessToken))
      .send(draftBody({ entryCode: 'sleep_test_01', partition: 'sleep' }))
      .expect(400);

    const dosage = await request(app.getHttpServer())
      .post('/v1/admin/advice/entries')
      .set(as(admin.accessToken))
      .send(draftBody({ entryCode: 'diet_test_02', body: '每日 15g 茯苓煮水' }))
      .expect(400);
    expect(String(dosage.body.message)).toContain('剂量');

    await request(app.getHttpServer())
      .post('/v1/admin/advice/entries')
      .set(as(admin.accessToken))
      .send(draftBody({ entryCode: 'diet_test_03', body: '详见 http://example.com' }))
      .expect(400);
  });

  it('合法创建 → 发布冻结 → 公开接口切换到新版本；已发布条目再改 409', async () => {
    const created = await request(app.getHttpServer())
      .post('/v1/admin/advice/entries')
      .set(as(admin.accessToken))
      .send(draftBody())
      .expect(201);
    expect(created.body.foods.map((food: { name: string }) => food.name)).toEqual(['山药', '莲子']);
    const entryId = created.body.id as string;

    await request(app.getHttpServer())
      .post(`/v1/admin/advice/versions/${DRAFT_VERSION}/publish`)
      .set(as(admin.accessToken))
      .expect(201);

    const current = await request(app.getHttpServer()).get('/v1/advice/current').expect(200);
    expect(current.body.version).toBe(DRAFT_VERSION);
    const diet = (
      current.body.partitions as Array<{ partition: string; entries: Array<{ entryCode: string }> }>
    ).find((item) => item.partition === 'diet');
    expect(diet?.entries.some((entry) => entry.entryCode === 'diet_test_01')).toBe(true);

    await request(app.getHttpServer())
      .put(`/v1/admin/advice/entries/${entryId}`)
      .set(as(admin.accessToken))
      .send({
        entryCode: 'diet_test_01',
        partition: 'diet',
        title: '改标题',
        body: '改正文',
        foodCodes: ['yam'],
      })
      .expect(409);
  });

  it('写入与发布均落审计', async () => {
    const createLog = await prisma.auditLog.findFirst({
      where: { action: 'advice.entry.create' },
      orderBy: { createdAt: 'desc' },
    });
    expect(createLog?.result).toBe('success');
    expect(createLog?.resource).toBe('advice');

    const publishLog = await prisma.auditLog.findFirst({
      where: { action: 'advice.version.publish' },
      orderBy: { createdAt: 'desc' },
    });
    expect(publishLog?.result).toBe('success');
    expect(publishLog?.resourceId).toBe(DRAFT_VERSION);
  });
});
