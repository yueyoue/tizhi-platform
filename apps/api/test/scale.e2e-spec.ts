import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const ADMIN_PHONE = '13922220001';
const OPS_PHONE = '13922220002';
const PHONES = [ADMIN_PHONE, OPS_PHONE];
const DEVICE = 'device-e2e-t21';
const PLACEHOLDER_VERSION = '0.1.0';

describe('量表配置（T2.1 验收）', () => {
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

  it('公开读取当前量表：27 题、9 体质各 3 题、9 道反向、5 级选项、占位标记', async () => {
    const res = await request(app.getHttpServer()).get('/v1/scale/current').expect(200);

    expect(res.body.version).toBe(PLACEHOLDER_VERSION);
    expect(res.body.placeholder).toBe(true);
    expect(res.body.questionCount).toBe(27);
    expect(res.body.checksum).toMatch(/^[0-9a-f]{64}$/);

    const questions = res.body.questions as Array<{
      seq: number;
      dimension: string;
      reverse: boolean;
      stem: string;
      options: Array<{ value: number; label: string }>;
    }>;
    expect(questions).toHaveLength(27);
    expect(questions.map((q) => q.seq)).toEqual(Array.from({ length: 27 }, (_, i) => i + 1));
    expect(new Set(questions.map((q) => q.dimension)).size).toBe(9);
    expect(questions.filter((q) => q.reverse)).toHaveLength(9);

    for (const question of questions) {
      expect(question.stem).toContain('【占位】');
      expect(question.options.map((option) => option.value)).toEqual([1, 2, 3, 4, 5]);
      expect(question.options.map((option) => option.label)).toEqual([
        '没有',
        '很少',
        '有时',
        '经常',
        '总是',
      ]);
    }
  });

  it('版本列表与指定版本详情；不存在的版本 → 404', async () => {
    const list = await request(app.getHttpServer()).get('/v1/scale/versions').expect(200);
    const target = list.body.items.find(
      (item: { version: string }) => item.version === PLACEHOLDER_VERSION,
    );
    expect(target).toBeTruthy();
    expect(target.questionCount).toBe(27);
    expect(target.status).toBe('published');
    expect(target.publishedAt).toBeTruthy();

    const detail = await request(app.getHttpServer())
      .get(`/v1/scale/versions/${PLACEHOLDER_VERSION}`)
      .expect(200);
    expect(detail.body.questions).toHaveLength(27);

    await request(app.getHttpServer()).get('/v1/scale/versions/9.9.9').expect(404);
  });

  it('后台只读：系统管理员可读量表版本，运营角色无权（403）', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/scale/versions')
      .set(as(admin.accessToken))
      .expect(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);

    const detail = await request(app.getHttpServer())
      .get(`/v1/admin/scale/versions/${PLACEHOLDER_VERSION}`)
      .set(as(admin.accessToken))
      .expect(200);
    expect(detail.body.questions).toHaveLength(27);

    await request(app.getHttpServer())
      .get('/v1/admin/scale/versions')
      .set(as(ops.accessToken))
      .expect(403);
  });

  it('后台无法增删题：所有写路由一律不存在（404），题库数量不变', async () => {
    const before = await prisma.scaleQuestion.count();

    await request(app.getHttpServer())
      .post('/v1/admin/scale/versions')
      .set(as(admin.accessToken))
      .send({ version: '0.2.0' })
      .expect(404);

    await request(app.getHttpServer())
      .put('/v1/admin/scale/questions/1')
      .set(as(admin.accessToken))
      .send({ stem: '改题' })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/v1/admin/scale/versions/${PLACEHOLDER_VERSION}`)
      .set(as(admin.accessToken))
      .expect(404);

    // 公开侧同样只有读路由
    await request(app.getHttpServer())
      .post('/v1/scale/versions')
      .send({ version: '0.2.0' })
      .expect(404);

    expect(await prisma.scaleQuestion.count()).toBe(before);
  });
});
