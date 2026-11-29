import { INestApplication } from '@nestjs/common';
import { BODY_PART_LABELS } from '@tizhi/shared';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const ADMIN_PHONE = '13911110001';
const OPS_PHONE = '13911110002';
const PHONES = [ADMIN_PHONE, OPS_PHONE];
const DEVICE = 'device-e2e-t23';

describe('标签映射（T2.3 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let admin: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };
  let originalMapping: { bodyPart: string; phraseCode: string } | null = null;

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

    const seeded = await prisma.questionLabelMapping.findFirst({
      where: { questionSeq: 1 },
      orderBy: { updatedAt: 'desc' },
    });
    if (seeded) {
      originalMapping = { bodyPart: seeded.bodyPart, phraseCode: seeded.phraseCode };
    }
  });

  afterAll(async () => {
    if (originalMapping) {
      const seeded = await prisma.questionLabelMapping.findFirst({
        where: { questionSeq: 1 },
        orderBy: { updatedAt: 'desc' },
      });
      if (seeded && seeded.bodyPart !== originalMapping.bodyPart) {
        await prisma.questionLabelMapping.update({
          where: { id: seeded.id },
          data: {
            bodyPart: originalMapping.bodyPart as never,
            phraseCode: originalMapping.phraseCode,
          },
        });
      }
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

  it('公开按部位分组：27 条映射、组内按题序、每部位最多 3 个并标 truncated', async () => {
    const res = await request(app.getHttpServer()).get('/v1/scale/labels').expect(200);
    const groups = res.body.groups as Array<{
      bodyPart: string;
      bodyPartLabel: string;
      total: number;
      truncated: boolean;
      items: Array<{ seq: number; dimension: string; phraseCode: string; labelText: string }>;
    }>;

    expect(groups.length).toBeGreaterThan(0);
    expect(groups.reduce((sum, group) => sum + group.total, 0)).toBe(27);

    for (const group of groups) {
      expect(group.bodyPartLabel).toBe(
        BODY_PART_LABELS[group.bodyPart as keyof typeof BODY_PART_LABELS],
      );
      expect(group.items.length).toBeLessThanOrEqual(3);
      expect(group.truncated).toBe(group.total > 3);
      const seqs = group.items.map((item) => item.seq);
      expect([...seqs].sort((a, b) => a - b)).toEqual(seqs);
      for (const item of group.items) {
        expect(item.labelText.length).toBeGreaterThan(0);
        expect(item.phraseCode).toBe(`q${item.seq}`);
      }
    }
  });

  it('后台读取：system_admin 可读，未登录 401，运营无权限 403', async () => {
    await request(app.getHttpServer()).get('/v1/admin/scale/labels').expect(401);

    const res = await request(app.getHttpServer())
      .get('/v1/admin/scale/labels')
      .set(as(admin.accessToken))
      .expect(200);
    expect(res.body.groups.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .get('/v1/admin/scale/labels')
      .set(as(ops.accessToken))
      .expect(403);
  });

  it('写入非枚举部位 / 库外短语 → 400；题序不存在 → 404', async () => {
    const invalidBodyPart = await request(app.getHttpServer())
      .put('/v1/admin/scale/questions/1/label')
      .set(as(admin.accessToken))
      .send({ bodyPart: 'unknown_part', phraseCode: 'q1' })
      .expect(400);
    expect(invalidBodyPart.body.code).toBe('VALIDATION_ERROR');

    const unknownPhrase = await request(app.getHttpServer())
      .put('/v1/admin/scale/questions/1/label')
      .set(as(admin.accessToken))
      .send({ bodyPart: 'mouth', phraseCode: 'not-in-library' })
      .expect(400);
    expect(String(unknownPhrase.body.message)).toContain('短语不在库内');

    await request(app.getHttpServer())
      .put('/v1/admin/scale/questions/999/label')
      .set(as(admin.accessToken))
      .send({ bodyPart: 'mouth', phraseCode: 'q1' })
      .expect(404);
  });

  it('运营角色写入 → 403（并落 denied 审计）', async () => {
    const deniedBefore = await prisma.auditLog.count({
      where: { result: 'denied', actorId: ops.userId },
    });
    await request(app.getHttpServer())
      .put('/v1/admin/scale/questions/1/label')
      .set(as(ops.accessToken))
      .send({ bodyPart: 'mouth', phraseCode: 'q1' })
      .expect(403);
    const deniedAfter = await prisma.auditLog.count({
      where: { result: 'denied', actorId: ops.userId },
    });
    expect(deniedAfter).toBe(deniedBefore + 1);
  });

  it('合法写入：200 + 前后值 + 分组立即生效 + 审计记录', async () => {
    const res = await request(app.getHttpServer())
      .put('/v1/admin/scale/questions/1/label')
      .set(as(admin.accessToken))
      .send({ bodyPart: 'mouth', phraseCode: 'q1' })
      .expect(200);

    expect(res.body.after.bodyPart).toBe('mouth');
    expect(res.body.after.bodyPartLabel).toBe('口');
    expect(res.body.after.seq).toBe(1);
    expect(res.body.after.labelText.length).toBeGreaterThan(0);

    const grouped = await request(app.getHttpServer()).get('/v1/scale/labels').expect(200);
    const mouth = (
      grouped.body.groups as Array<{ bodyPart: string; items: Array<{ seq: number }> }>
    ).find((group) => group.bodyPart === 'mouth');
    expect(mouth?.items.some((item) => item.seq === 1)).toBe(true);

    const log = await prisma.auditLog.findFirst({
      where: { action: 'scale.label.update' },
      orderBy: { createdAt: 'desc' },
    });
    expect(log?.result).toBe('success');
    expect(log?.resourceId).toBe('1');
    expect(log?.after).toEqual(expect.objectContaining({ bodyPart: 'mouth' }));
    expect(log?.before).toEqual(
      expect.objectContaining({ bodyPart: originalMapping?.bodyPart ?? 'limbs' }),
    );

    // 复原，避免影响同 run 内其它用例
    if (originalMapping) {
      await request(app.getHttpServer())
        .put('/v1/admin/scale/questions/1/label')
        .set(as(admin.accessToken))
        .send({ bodyPart: originalMapping.bodyPart, phraseCode: originalMapping.phraseCode })
        .expect(200);
    }
  });
});
