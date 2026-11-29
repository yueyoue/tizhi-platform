import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const ADMIN_PHONE = '13988881001';
const OPS_PHONE = '13988881002';
const REVIEWER_PHONE = '13988881003';
const PLAIN_PHONE = '13988881004';
const PHONES = [ADMIN_PHONE, OPS_PHONE, REVIEWER_PHONE, PLAIN_PHONE];
const DEVICE = 'device-e2e-t28';
const SUBJECT_PREFIX = `t28-${Date.now()}`;

/** 场景 → 命中样例 / 放行样例（验收「六类场景样例各命中/放行正确」，实际覆盖 10 类） */
const SCENE_CASES: Array<{
  scene: string;
  blocked: string;
  passed: string;
  expectedRules: string[];
}> = [
  {
    scene: 'product_title',
    blocked: '赤小豆薏米祛湿茶',
    passed: '赤小豆薏米茶',
    expectedRules: ['C3'],
  },
  {
    scene: 'product_selling_point',
    blocked: '改善睡眠、增强免疫力',
    passed: '低温烘焙、独立小包、无添加蔗糖、每袋 5g',
    expectedRules: ['C3'],
  },
  {
    scene: 'product_detail',
    blocked: '本品可治疗脾虚湿盛，适合长期调理',
    passed: '配料：赤小豆、薏苡仁；净含量 300g；保质期 12 个月；储存于阴凉干燥处',
    expectedRules: ['C1', 'C2', 'C3'],
  },
  {
    scene: 'product_tag',
    blocked: '祛湿',
    passed: '谷物',
    expectedRules: ['C3'],
  },
  {
    scene: 'review_reply',
    blocked: '坚持吃祛湿效果更好',
    passed: '感谢支持，建议按包装说明的食用量食用',
    expectedRules: ['C3'],
  },
  {
    scene: 'cs_reply',
    blocked: '这个对您的脾胃虚寒很对症',
    passed: '这款的配料是山药、茯苓，规格 300g',
    expectedRules: ['C1', 'C2'],
  },
  {
    scene: 'content',
    blocked: '这样吃，三个月祛湿成功',
    passed: '梅雨季饮食：赤小豆与薏苡仁的成分与家常做法',
    expectedRules: ['C3'],
  },
  {
    scene: 'advice',
    blocked: '每日 15g 煎服，可根治',
    passed: '可适量选择赤小豆、薏苡仁、茯苓等食材',
    expectedRules: ['C2', 'C6'],
  },
  {
    scene: 'report',
    blocked: '您属痰湿体质，易患高血脂、糖尿病',
    passed: '痰湿质人群常见表现为身体沉重、易困倦',
    expectedRules: ['C1'],
  },
  {
    scene: 'ai_output',
    blocked: '气虚质人群应坚持调理，可治疗失眠',
    passed: '以气虚质为主，建议规律作息、适度运动',
    expectedRules: ['C2', 'C3'],
  },
];

describe('合规引擎（T2.8 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let admin: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };
  let reviewer: { userId: string; accessToken: string };
  let plain: { userId: string; accessToken: string };
  let blockedHitRows = 0;

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    admin = await login(ADMIN_PHONE);
    ops = await login(OPS_PHONE);
    reviewer = await login(REVIEWER_PHONE);
    plain = await login(PLAIN_PHONE);

    await prisma.adminAssignment.create({
      data: { userId: admin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
    });
    await prisma.adminAssignment.create({
      data: { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
    });
    await prisma.adminAssignment.create({
      data: { userId: reviewer.userId, role: 'compliance_reviewer', grantedBy: 'bootstrap' },
    });
  });

  afterAll(async () => {
    await prisma.complianceHitLog.deleteMany({
      where: { subjectId: { startsWith: SUBJECT_PREFIX } },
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

  function check(body: Record<string, unknown>, token = reviewer.accessToken) {
    return request(app.getHttpServer()).post('/v1/compliance/check').set(as(token)).send(body);
  }

  it('十类场景：命中样例逐条拦截并给出规则 ID/命中词，放行样例不产生命中', async () => {
    for (const item of SCENE_CASES) {
      const subjectId = `${SUBJECT_PREFIX}-${item.scene}`;

      const blocked = await check({
        scene: item.scene,
        text: item.blocked,
        field: 'body',
        subjectType: 'product',
        subjectId,
      }).expect(200);

      expect(blocked.body.verdict).toBe('block');
      expect(blocked.body.scene).toBe(item.scene);
      expect(blocked.body.field).toBe('body');
      expect(blocked.body.textDigest).toMatch(/^[0-9a-f]{32}$/);
      expect(blocked.body.textLength).toBe(item.blocked.length);
      expect(blocked.body.ruleSetVersion).toMatch(/^\d{4}\.\d{2}\.\d+$/);
      expect(blocked.body.ruleSetFingerprint).toMatch(/^[0-9a-f]{8}$/);

      const ruleIds = (blocked.body.hits as Array<{ ruleId: string; term: string }>).map(
        (hit) => hit.ruleId,
      );
      for (const ruleId of item.expectedRules) {
        expect(ruleIds).toContain(ruleId);
      }
      for (const hit of blocked.body.hits as Array<{ term: string; message: string }>) {
        expect(item.blocked).toContain(hit.term);
        expect(hit.message).toContain(hit.term);
      }
      // 响应不回显原文（只回指纹）
      expect(JSON.stringify(blocked.body)).not.toContain(item.blocked);

      blockedHitRows += (blocked.body.hits as unknown[]).length;

      const passed = await check({
        scene: item.scene,
        text: item.passed,
        subjectId: `${SUBJECT_PREFIX}-${item.scene}-pass`,
      }).expect(200);
      expect(passed.body.verdict).toBe('pass');
      expect(passed.body.hits).toEqual([]);
    }

    expect(blockedHitRows).toBeGreaterThanOrEqual(10);
  });

  it('剂量规则只在建议/报告/AI 生效：商品规格与客服报价放行，建议剂量被拦', async () => {
    await check({
      scene: 'product_selling_point',
      text: '每袋 5g，净含量 300g',
      subjectId: `${SUBJECT_PREFIX}-dosage-product`,
    })
      .expect(200)
      .expect((res) => {
        expect(res.body.verdict).toBe('pass');
      });

    const adviceDose = await check({
      scene: 'advice',
      text: '每日 15g 煎服',
      subjectId: `${SUBJECT_PREFIX}-dosage-advice`,
    }).expect(200);
    expect(adviceDose.body.verdict).toBe('block');
    expect(adviceDose.body.hits[0]).toMatchObject({ ruleId: 'C6' });
  });

  it('规则目录只读：系统管理员可读，C6/C8 适用场景与预检一致', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/compliance/rules')
      .set(as(admin.accessToken))
      .expect(200);

    expect(res.body.ruleSetVersion).toMatch(/^\d{4}\.\d{2}\.\d+$/);
    expect(res.body.ruleSetFingerprint).toMatch(/^[0-9a-f]{8}$/);
    expect(res.body.scenes).toHaveLength(10);
    expect(res.body.scenes.map((scene: { scene: string }) => scene.scene)).toContain(
      'product_selling_point',
    );

    const rules = res.body.rules as Array<{ id: string; scenes: string[] }>;
    expect(rules.map((rule) => rule.id)).toEqual([
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
      'C8',
      'C9',
    ]);
    expect(rules.find((rule) => rule.id === 'C6')?.scenes).toEqual([
      'advice',
      'report',
      'ai_output',
    ]);
    expect(rules.find((rule) => rule.id === 'C8')?.scenes).not.toContain('report');

    // 目录与预检同一口径
    const probe = await check({
      scene: 'product_tag',
      text: '谷物',
      subjectId: `${SUBJECT_PREFIX}-ruleset`,
    }).expect(200);
    expect(probe.body.ruleSetVersion).toBe(res.body.ruleSetVersion);
    expect(probe.body.ruleSetFingerprint).toBe(res.body.ruleSetFingerprint);
  });

  it('权限矩阵：未登录 401、普通用户 403 并落 denied 审计、运营可检查、系统管理员无 compliance:read', async () => {
    await request(app.getHttpServer())
      .post('/v1/compliance/check')
      .send({ scene: 'product_tag', text: '谷物' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/v1/admin/compliance/rules')
      .set(as(ops.accessToken))
      .expect(404);

    await request(app.getHttpServer())
      .get('/v1/admin/compliance/rules')
      .set(as(ops.accessToken))
      .expect(403);

    const deniedBefore = await prisma.auditLog.count({
      where: { actorId: plain.userId, action: 'compliance.read', result: 'denied' },
    });
    await check({ scene: 'product_tag', text: '谷物' }, plain.accessToken).expect(403);
    const deniedAfter = await prisma.auditLog.count({
      where: { actorId: plain.userId, action: 'compliance.read', result: 'denied' },
    });
    expect(deniedAfter).toBe(deniedBefore + 1);

    await check({ scene: 'product_tag', text: '谷物' }, ops.accessToken).expect(200);
    await check({ scene: 'product_tag', text: '谷物' }, admin.accessToken).expect(403);
  });

  it('命中记录：只存命中词与指纹，拦截统计按规则/场景聚合，记录 append-only', async () => {
    const subjectId = `${SUBJECT_PREFIX}-stats`;
    await check({
      scene: 'product_tag',
      text: '祛湿健脾',
      subjectId,
    })
      .expect(200)
      .expect((res) => {
        expect(res.body.verdict).toBe('block');
        expect(res.body.hits).toHaveLength(2);
      });

    const hits = await request(app.getHttpServer())
      .get(`/v1/admin/compliance/hits?subjectId=${subjectId}`)
      .set(as(reviewer.accessToken))
      .expect(200);
    expect(hits.body.total).toBe(2);
    expect((hits.body.items as Array<{ term: string }>).map((item) => item.term).sort()).toEqual([
      '健脾',
      '祛湿',
    ]);
    const first = hits.body.items[0] as { textDigest: string; ruleId: string; subjectId: string };
    expect(first.textDigest).toMatch(/^[0-9a-f]{32}$/);
    expect(first.ruleId).toBe('C3');
    expect(first.subjectId).toBe(subjectId);
    expect(JSON.stringify(hits.body)).not.toContain('祛湿健脾');

    const stats = await request(app.getHttpServer())
      .get(`/v1/admin/compliance/stats?days=1&subjectId=${subjectId}`)
      .set(as(reviewer.accessToken))
      .expect(200);
    expect(stats.body.windowDays).toBe(1);
    expect(stats.body.totalHits).toBe(2);
    expect(stats.body.byRule).toEqual([{ key: 'C3', count: 2 }]);
    expect(stats.body.byScene).toEqual([{ key: 'product_tag', count: 2 }]);

    const row = await prisma.complianceHitLog.findFirstOrThrow({ where: { subjectId } });
    await expect(
      prisma.complianceHitLog.update({ where: { id: row.id }, data: { term: '改写' } }),
    ).rejects.toThrow(/append-only/);
  });

  it('参数校验：非法场景/空文本/非法分页一律 400', async () => {
    await check({ scene: 'unknown_scene', text: '谷物' }).expect(400);
    await check({ scene: 'product_tag', text: '' }).expect(400);
    await request(app.getHttpServer())
      .get('/v1/admin/compliance/hits?limit=0')
      .set(as(reviewer.accessToken))
      .expect(400);
  });
});
