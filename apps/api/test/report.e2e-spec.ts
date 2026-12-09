import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const USER_PHONE = '13900003311';
const OTHER_PHONE = '13900003322';
const ADMIN_PHONE = '13900003333';
const PHONES = [USER_PHONE, OTHER_PHONE, ADMIN_PHONE];
const DEVICE = 'device-e2e-t26';
/** 测试专用模板版本（afterAll 删除，避免污染后续 run 的「当前模板」） */
const TEST_TEMPLATE_VERSION = '1.1';

interface SnapshotBody {
  id: string;
  assessmentSessionId: string;
  scaleVersion: string;
  mappingVersion: string;
  adviceVersion: string;
  templateVersion: string;
  aiModelVersion: string | null;
  promptVersion: string | null;
  generatedAt: string;
  createdAt: string;
  html: string;
  conclusion: { scoring: { conclusion: string }; adviceEntryCodes: string[] };
}

describe('报告渲染与快照（T2.6 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let user: { userId: string; accessToken: string };
  let other: { userId: string; accessToken: string };
  let admin: { userId: string; accessToken: string };
  let submittedId: string;
  let firstSnapshot: SnapshotBody;

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    user = await login(USER_PHONE);
    other = await login(OTHER_PHONE);
    admin = await login(ADMIN_PHONE);
    await prisma.adminAssignment.create({
      data: { userId: admin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
    });
    await grantHealth(other.accessToken);
  });

  afterAll(async () => {
    await prisma.reportSnapshot.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.reportTemplate.deleteMany({ where: { version: TEST_TEMPLATE_VERSION } });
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

  async function createSession(accessToken: string, submit: boolean): Promise<string> {
    const created = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(accessToken))
      .expect(201);
    const sessionId = created.body.id as string;
    const answers = Array.from({ length: 27 }, (_, index) => ({ seq: index + 1, value: 3 }));
    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers })
      .expect(200);
    if (submit) {
      await request(app.getHttpServer())
        .post(`/v1/assessments/${sessionId}/submit`)
        .set(as(accessToken))
        .expect(200);
    }
    return sessionId;
  }

  it('未单独同意健康数据 → 生成报告 403', async () => {
    const denied = await request(app.getHttpServer())
      .post(`/v1/assessments/not-exists/report`)
      .set(as(user.accessToken))
      .expect(403);
    expect(denied.body.code).toBe('FORBIDDEN');
  });

  it('会话未提交 → 409（已提交才能出报告）', async () => {
    await grantHealth(user.accessToken);
    const draftId = await createSession(user.accessToken, false);
    const res = await request(app.getHttpServer())
      .post(`/v1/assessments/${draftId}/report`)
      .set(as(user.accessToken))
      .expect(409);
    expect(String(res.body.message)).toContain('尚未提交');
  });

  it('生成报告：四版本号落库、必填合规元素齐备、无脚本外链', async () => {
    submittedId = await createSession(user.accessToken, true);
    const res = await request(app.getHttpServer())
      .post(`/v1/assessments/${submittedId}/report`)
      .set(as(user.accessToken))
      .expect(200);
    firstSnapshot = res.body as SnapshotBody;

    expect(firstSnapshot.assessmentSessionId).toBe(submittedId);
    expect(firstSnapshot.scaleVersion).toBe('0.1.0');
    expect(firstSnapshot.adviceVersion).toBe('0.1.0');
    expect(firstSnapshot.templateVersion).toBe('1');
    expect(firstSnapshot.mappingVersion).toMatch(/^0\.1\.0-[0-9a-f]{12}$/);
    // T2.7：AI 网关接入后，走 Mock provider 也要落模型与提示词版本
    expect(firstSnapshot.aiModelVersion).toBe('mock-2026.11');
    // 并发的 AI 用例可能临时发布新提示词版本，这里只断言「有版本」而非精确值
    expect(firstSnapshot.promptVersion).toBeTruthy();

    const html = firstSnapshot.html;
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('AI 评测');
    expect(html).toContain('GB/T 46939—2025');
    expect(html).toContain('不构成医学诊断');
    expect(html).toContain('北京时间');
    expect(html).toContain('量表版本 0.1.0');
    expect(html).toContain('模板版本 1');
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/https?:\/\//i);
    expect(html).not.toContain('<details');
    expect(firstSnapshot.conclusion.adviceEntryCodes.length).toBeGreaterThan(0);

    // T2.10 结果页：§4.1.8 四分法标题 + §4.1.9 ⑥ 作答回看（均常驻正文，不可折叠）
    expect(html).toContain('体质倾向：');
    expect(html).toContain('我的作答');
    expect(html).toMatch(/<ol class="answers-list">/);
    const answersBlock = html.slice(html.indexOf('我的作答'));
    expect((answersBlock.match(/<li>/g) ?? []).length).toBe(27);
    expect(answersBlock).toContain('（3 分）');
    expect(answersBlock).not.toContain('<details');
  });

  it('T5.2 A2：报告页 / 导出长图（同一 HTML）/ 分享卡三处均有 AI 标识且无关闭入口', async () => {
    // ① 报告页：页头徽标 + 页脚说明都带显式标识
    const page = await request(app.getHttpServer())
      .get(`/v1/reports/${firstSnapshot.id}?format=html`)
      .set(as(user.accessToken))
      .expect(200);
    expect(page.text).toContain('AI 评测');
    expect(page.text).toContain('AI 评测说明');
    expect(page.text).toContain('本报告解读文案由 AI 辅助生成');

    // ② 导出长图复用同一 HTML：同一端点同一份内容，标识自然继承
    const exported = await request(app.getHttpServer())
      .get(`/v1/assessments/${submittedId}/report?format=html`)
      .set(as(user.accessToken))
      .expect(200);
    expect(exported.text).toBe(page.text);

    // ③ 分享卡：同样带徽标、说明与非诊断声明，且无脚本外链折叠层
    const card = await request(app.getHttpServer())
      .get(`/v1/reports/${firstSnapshot.id}?format=card`)
      .set(as(user.accessToken))
      .expect(200);
    expect(String(card.headers['content-type'])).toContain('text/html');
    expect(card.text).toContain('AI 评测');
    expect(card.text).toContain('AI 评测说明');
    expect(card.text).toContain('本报告解读文案由 AI 辅助生成');
    expect(card.text).toContain('不构成医学诊断');
    expect(card.text).toContain('体质倾向：');
    expect(card.text).not.toMatch(/<script/i);
    expect(card.text).not.toMatch(/https?:\/\//i);
    expect(card.text).not.toContain('<details');

    // 无关闭入口：未知 format 只回 JSON（不产生「去标识」的 HTML），布局上传参也不能关标识
    const unknown = await request(app.getHttpServer())
      .get(`/v1/reports/${firstSnapshot.id}?format=hide-ai`)
      .set(as(user.accessToken))
      .expect(200);
    expect(String(unknown.headers['content-type'])).toContain('application/json');
    expect(unknown.body.html).toContain('AI 评测');
    const withHideParam = await request(app.getHttpServer())
      .get(`/v1/reports/${firstSnapshot.id}?format=html&hideAiIdentity=true`)
      .set(as(user.accessToken))
      .expect(200);
    expect(withHideParam.text).toContain('AI 评测');
    expect(withHideParam.text).toContain('AI 评测说明');
  });

  it('结果页标签来自映射配置：HTML 标签与 /v1/scale/labels 文案一致', async () => {
    const groups = await request(app.getHttpServer()).get('/v1/scale/labels').expect(200);
    const labelTexts = (groups.body.groups as Array<{ items: Array<{ labelText: string }> }>)
      .flatMap((group) => group.items.map((item) => item.labelText))
      .filter((text) => text.length > 0);
    expect(labelTexts.length).toBeGreaterThan(0);
    for (const labelText of labelTexts) {
      expect(firstSnapshot.html).toContain(labelText);
    }
  });

  it('同会话同模板重复生成 → 同一快照（幂等，不重复渲染）', async () => {
    const again = await request(app.getHttpServer())
      .post(`/v1/assessments/${submittedId}/report`)
      .set(as(user.accessToken))
      .expect(200);
    expect(again.body.id).toBe(firstSnapshot.id);
    expect(again.body.html).toBe(firstSnapshot.html);
    expect(again.body.generatedAt).toBe(firstSnapshot.generatedAt);
  });

  it('他人会话/他人快照 → 404；format=html 返回 text/html', async () => {
    await request(app.getHttpServer())
      .post(`/v1/assessments/${submittedId}/report`)
      .set(as(other.accessToken))
      .expect(404);

    await request(app.getHttpServer())
      .get(`/v1/reports/${firstSnapshot.id}`)
      .set(as(other.accessToken))
      .expect(404);

    const htmlRes = await request(app.getHttpServer())
      .get(`/v1/assessments/${submittedId}/report?format=html`)
      .set(as(user.accessToken))
      .expect(200);
    expect(String(htmlRes.headers['content-type'])).toContain('text/html');
    expect(htmlRes.text.startsWith('<!doctype html>')).toBe(true);
  });

  it('历史列表只返回元信息（不含 HTML）', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/reports?limit=10')
      .set(as(user.accessToken))
      .expect(200);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
    const items = res.body.items as Record<string, unknown>[];
    expect(items[0].html).toBeUndefined();
    expect(items[0].templateVersion).toBe('1');
  });

  it('模板 layout 只允许版式字段；版本号重复 409；普通用户访问后台 403', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/report-templates')
      .set(as(admin.accessToken))
      .send({ version: '1.2', layout: { html: '<b>注入</b>' } })
      .expect(400);

    await request(app.getHttpServer())
      .post('/v1/admin/report-templates')
      .set(as(admin.accessToken))
      .send({ version: '1', layout: { theme: 'warm' } })
      .expect(409);

    await request(app.getHttpServer())
      .get('/v1/admin/report-templates')
      .set(as(user.accessToken))
      .expect(403);
  });

  it('A6：模板升级后新快照另存，旧快照 HTML 逐字不变且不可改', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/report-templates')
      .set(as(admin.accessToken))
      .send({
        version: TEST_TEMPLATE_VERSION,
        layout: { theme: 'warm', sectionOrder: ['advice', 'clusters', 'conclusion'] },
        note: '测试模板：暖色 + 建议提前',
      })
      .expect(201);

    // 发布前仍用 v1（幂等命中旧快照）
    const beforePublish = await request(app.getHttpServer())
      .post(`/v1/assessments/${submittedId}/report`)
      .set(as(user.accessToken))
      .expect(200);
    expect(beforePublish.body.templateVersion).toBe('1');

    await request(app.getHttpServer())
      .post(`/v1/admin/report-templates/${TEST_TEMPLATE_VERSION}/publish`)
      .set(as(admin.accessToken))
      .expect(201);

    const second = await request(app.getHttpServer())
      .post(`/v1/assessments/${submittedId}/report`)
      .set(as(user.accessToken))
      .expect(200);
    expect(second.body.id).not.toBe(firstSnapshot.id);
    expect(second.body.templateVersion).toBe(TEST_TEMPLATE_VERSION);
    expect(second.body.html).not.toBe(firstSnapshot.html);
    const secondHtml = String(second.body.html);
    expect(secondHtml).toContain('theme-warm');
    // 区块顺序被模板改变：建议区 → 标签簇 → 结论卡
    expect(secondHtml.indexOf('class="advice"')).toBeLessThan(
      secondHtml.indexOf('class="clusters"'),
    );
    expect(secondHtml.indexOf('class="clusters"')).toBeLessThan(
      secondHtml.indexOf('aria-label="体质倾向"'),
    );

    const old = await request(app.getHttpServer())
      .get(`/v1/reports/${firstSnapshot.id}`)
      .set(as(user.accessToken))
      .expect(200);
    expect(old.body.html).toBe(firstSnapshot.html);
    expect(old.body.templateVersion).toBe('1');

    await expect(
      prisma.reportSnapshot.update({
        where: { id: firstSnapshot.id },
        data: { html: '<p>tampered</p>' },
      }),
    ).rejects.toThrow(/append-only/);
  });
});
