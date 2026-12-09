import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const USER_PHONE = '13900004411';
const OPS_PHONE = '13900004412';
const ADMIN_PHONE = '13900004413';
const PHONES = [USER_PHONE, OPS_PHONE, ADMIN_PHONE];
const DEVICE = 'device-e2e-t27';
/** 测试专用提示词版本（用例末尾与 afterAll 都会删除，避免影响「当前已发布提示词」） */
const TEST_PROMPT_VERSION = '1.1';
/**
 * 九体质全打 4 分（各维度 75）→ 与 T2.6 用例的全 3 分结论指纹不同，
 * 缓存键天然隔离（缓存键含结论指纹），避免并发测试互相命中缓存。
 */
const ANSWER_VALUE = 4;
/** 全 4 分时主体质仍取声明序第一个偏颇维度 qixu */
const FALLBACK_TEXT = '容易感觉疲乏、气短';

interface SnapshotBody {
  id: string;
  aiModelVersion: string | null;
  promptVersion: string | null;
  html: string;
  conclusion: { ai: { source: 'ai' | 'fallback'; modelVersion: string; promptVersion: string } };
}

describe('AI 网关（T2.7 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  const createdSessionIds: string[] = [];
  let user: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };
  let admin: { userId: string; accessToken: string };

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    user = await login(USER_PHONE);
    ops = await login(OPS_PHONE);
    admin = await login(ADMIN_PHONE);
    await prisma.adminAssignment.createMany({
      data: [
        { userId: admin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
      ],
    });
    await grantHealth(user.accessToken);
  });

  afterAll(async () => {
    process.env.AI_MOCK_MODE = 'ok';
    delete process.env.LLM_TIMEOUT_MS;
    await prisma.aiInvocation.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.complianceHitLog.deleteMany({ where: { subjectId: { in: createdSessionIds } } });
    await prisma.aiCacheEntry.deleteMany({});
    await prisma.aiPromptVersion.deleteMany({
      where: { version: { in: [TEST_PROMPT_VERSION, '1.2'] } },
    });
    await prisma.reportSnapshot.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.assessmentSession.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.consentRecord.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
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

  async function grantHealth(accessToken: string): Promise<void> {
    await request(app.getHttpServer())
      .post('/v1/consents/grant')
      .set(as(accessToken))
      .send({ items: [{ code: 'health_data', version: '1.0.0' }] })
      .expect(200);
  }

  /** 新会话 + 固定作答并提交（结论固定，便于验证缓存键） */
  async function submittedSession(): Promise<string> {
    const created = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(user.accessToken))
      .expect(201);
    const sessionId = created.body.id as string;
    createdSessionIds.push(sessionId);
    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(user.accessToken))
      .send({
        answers: Array.from({ length: 27 }, (_, index) => ({
          seq: index + 1,
          value: ANSWER_VALUE,
        })),
      })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/submit`)
      .set(as(user.accessToken))
      .expect(200);
    return sessionId;
  }

  async function generateReport(sessionId: string): Promise<SnapshotBody> {
    const res = await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/report`)
      .set(as(user.accessToken))
      .expect(200);
    return res.body as SnapshotBody;
  }

  async function clearCache(): Promise<void> {
    await request(app.getHttpServer())
      .delete('/v1/admin/ai/cache?all=true')
      .set(as(admin.accessToken))
      .expect(200);
  }

  it('正常链路：Mock 输出过校验后进入报告，快照落模型与提示词版本', async () => {
    const sessionId = await submittedSession();
    const snapshot = await generateReport(sessionId);

    expect(snapshot.aiModelVersion).toBe('mock-2026.11');
    // 并发的其他用例可能临时发布新提示词版本，这里只断言「是 1.x」
    expect(snapshot.promptVersion).toMatch(/^1(\.\d)?$/);
    expect(snapshot.conclusion.ai.source).toBe('ai');
    expect(snapshot.html).toContain('AI 辅助生成');
    expect(snapshot.html).toContain('日常注意作息规律');

    const invocation = await prisma.aiInvocation.findFirst({
      where: { assessmentSessionId: sessionId },
      orderBy: { createdAt: 'desc' },
    });
    expect(invocation?.status).toBe('success');
    expect(invocation?.cacheHit).toBe(false);
    // 请求摘要不含作答明细与手机号
    expect(JSON.stringify(invocation?.requestSummary)).not.toMatch(/1390000|answers/);
  });

  it('缓存命中：同结论第二个会话不再调用模型', async () => {
    const first = await submittedSession();
    const firstSnapshot = await generateReport(first);

    const second = await submittedSession();
    const secondSnapshot = await generateReport(second);

    // 主题取决于「当前已发布模板」：report 用例会并发发布 warm 版式（既有用例行为），
    // 两次生成可能跨过发布点。缓存命中的不变量是 AI 文案一致，故主题归一后再比 HTML。
    const normalizeTheme = (html: string) => html.replace(/theme-(light|warm)/g, 'theme');
    expect(secondSnapshot.conclusion.ai).toEqual(firstSnapshot.conclusion.ai);
    expect(normalizeTheme(secondSnapshot.html)).toBe(normalizeTheme(firstSnapshot.html));
    const invocation = await prisma.aiInvocation.findFirst({
      where: { assessmentSessionId: second },
      orderBy: { createdAt: 'desc' },
    });
    expect(invocation?.cacheHit).toBe(true);
    expect(invocation?.latencyMs).toBe(0);
  });

  const REJECT_CASES = [
    { mode: 'malformed', reason: 'schema_invalid' },
    { mode: 'unsafe', reason: 'banned_word' },
    { mode: 'dosage', reason: 'dosage' },
    { mode: 'link', reason: 'link_or_brand' },
    { mode: 'unknown_entry', reason: 'entry_not_allowed' },
    { mode: 'new_conclusion', reason: 'new_conclusion' },
  ] as const;

  it.each(REJECT_CASES)('校验失败回落预置文案：$mode → $reason', async ({ mode, reason }) => {
    await clearCache();
    process.env.AI_MOCK_MODE = mode;
    try {
      const sessionId = await submittedSession();
      const snapshot = await generateReport(sessionId);

      expect(snapshot.conclusion.ai.source).toBe('fallback');
      expect(snapshot.html).toContain(FALLBACK_TEXT);
      expect(snapshot.html).toContain('本次解读文案为平台预置');

      const invocation = await prisma.aiInvocation.findFirst({
        where: { assessmentSessionId: sessionId },
        orderBy: { createdAt: 'desc' },
      });
      expect(invocation?.status).toBe('rejected');
      expect(invocation?.reasonCode).toBe(reason);
      expect(invocation?.validationErrors).toBeTruthy();
    } finally {
      process.env.AI_MOCK_MODE = 'ok';
    }
  });

  it('T5.1 AI 入口：V1–V9 通过但命中合规词库时整包回落，命中留痕带规则 ID', async () => {
    await clearCache();
    process.env.AI_MOCK_MODE = 'compliance';
    try {
      const sessionId = await submittedSession();
      const snapshot = await generateReport(sessionId);

      expect(snapshot.conclusion.ai.source).toBe('fallback');
      expect(snapshot.html).toContain(FALLBACK_TEXT);
      expect(snapshot.html).not.toContain('祛湿');

      const hits = await prisma.complianceHitLog.findMany({
        where: { scene: 'ai_output', subjectId: sessionId },
      });
      expect(hits.some((hit) => hit.ruleId === 'C3' && hit.term === '祛湿')).toBe(true);
      expect(hits.every((hit) => hit.subjectType === 'ai_output')).toBe(true);
      expect(JSON.stringify(hits)).not.toContain('以气虚质为主');

      const invocation = await prisma.aiInvocation.findFirst({
        where: { assessmentSessionId: sessionId },
        orderBy: { createdAt: 'desc' },
      });
      expect(invocation?.status).toBe('rejected');
      expect(invocation?.reasonCode).toBe('banned_word');
      expect(JSON.stringify(invocation?.validationErrors)).toContain('compliance');
    } finally {
      process.env.AI_MOCK_MODE = 'ok';
    }
  });

  it('A10 超时：仍出报告，留痕 status=timeout', async () => {
    await clearCache();
    process.env.AI_MOCK_MODE = 'timeout';
    process.env.LLM_TIMEOUT_MS = '300';
    try {
      const sessionId = await submittedSession();
      const snapshot = await generateReport(sessionId);

      expect(snapshot.html).toContain(FALLBACK_TEXT);
      expect(snapshot.html).toContain('本次解读文案为平台预置');

      const invocation = await prisma.aiInvocation.findFirst({
        where: { assessmentSessionId: sessionId },
        orderBy: { createdAt: 'desc' },
      });
      expect(invocation?.status).toBe('timeout');
      expect(invocation?.latencyMs).toBeGreaterThanOrEqual(300);
    } finally {
      process.env.AI_MOCK_MODE = 'ok';
      delete process.env.LLM_TIMEOUT_MS;
    }
  });

  it('越权：普通用户读提示词 403、运营读留痕 403', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/ai/prompts')
      .set(as(user.accessToken))
      .expect(403);
    await request(app.getHttpServer())
      .get('/v1/admin/ai/invocations')
      .set(as(ops.accessToken))
      .expect(403);
  });

  it('后台：提示词新建/发布写审计、非法占位符 400、清缓存写审计、升级后缓存键失效', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/ai/prompts')
      .set(as(admin.accessToken))
      .send({
        version: TEST_PROMPT_VERSION,
        systemPrompt: '测试提示词：只改写给定内容。',
        userTemplate: '结论：{{conclusion}}；建议：{{advice}}；年龄段：{{ageBand}}',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/v1/admin/ai/prompts/${TEST_PROMPT_VERSION}/publish`)
      .set(as(admin.accessToken))
      .expect(201);

    const createAudit = await prisma.auditLog.findFirst({
      where: { action: 'ai.prompt.create', actorId: admin.userId },
    });
    const publishAudit = await prisma.auditLog.findFirst({
      where: { action: 'ai.prompt.publish', actorId: admin.userId },
    });
    expect(createAudit).not.toBeNull();
    expect(publishAudit).not.toBeNull();

    // 非法占位符 → 400（防止把作答明细/身份信息喂给模型）
    await request(app.getHttpServer())
      .post('/v1/admin/ai/prompts')
      .set(as(admin.accessToken))
      .send({ version: '1.2', systemPrompt: 'x', userTemplate: '{{answer}}' })
      .expect(400);

    await request(app.getHttpServer())
      .delete('/v1/admin/ai/cache?all=true')
      .set(as(admin.accessToken))
      .expect(200);
    const purgeAudit = await prisma.auditLog.findFirst({
      where: { action: 'ai.cache.purge', actorId: admin.userId },
    });
    expect(purgeAudit).not.toBeNull();

    // 提示词升级后：缓存键变化 → 重新调用，快照记录新版本
    const sessionId = await submittedSession();
    const snapshot = await generateReport(sessionId);
    expect(snapshot.promptVersion).toBe(TEST_PROMPT_VERSION);
    expect(snapshot.conclusion.ai.source).toBe('ai');

    // 用完即删，让「当前已发布」回落到 seed 的 v1，避免污染其他用例
    await prisma.aiPromptVersion.deleteMany({ where: { version: TEST_PROMPT_VERSION } });
  });

  it('健康度：返回 provider 与近 7 日统计', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/ai/health')
      .set(as(admin.accessToken))
      .expect(200);
    expect(res.body.provider).toBe('mock');
    expect(res.body.promptVersion).toMatch(/^1(\.\d)?$/);
    expect(res.body.invocations).toBeGreaterThanOrEqual(1);
    expect(typeof res.body.cacheHitRate).toBe('number');
    expect(typeof res.body.fallbackRate).toBe('number');
  });
});
