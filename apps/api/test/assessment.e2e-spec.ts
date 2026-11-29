import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const PHONE = '13900001111';
const OTHER_PHONE = '13900002222';
const PHONES = [PHONE, OTHER_PHONE];
const DEVICE = 'device-e2e-t24';

describe('评测会话（T2.4 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
  });

  afterAll(async () => {
    await prisma.assessmentSession.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.consentRecord.deleteMany({ where: { userId: { in: createdUserIds } } });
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

  async function grantHealth(accessToken: string): Promise<void> {
    await request(app.getHttpServer())
      .post('/v1/consents/grant')
      .set(as(accessToken))
      .send({ items: [{ code: 'health_data', version: '1.0.0' }] })
      .expect(200);
  }

  function answersOf(seqs: number[], value = 3): { seq: number; value: number }[] {
    return seqs.map((seq) => ({ seq, value }));
  }

  function range(start: number, end: number): number[] {
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }

  it('未单独同意健康数据 → 创建会话 403', async () => {
    const { accessToken } = await login(PHONE);
    const denied = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(accessToken))
      .expect(403);
    expect(denied.body.code).toBe('FORBIDDEN');
  });

  it('同意后可创建会话；分屏保存按题序合并；非法题序/分值 400', async () => {
    const { accessToken } = await login(PHONE);
    await grantHealth(accessToken);

    const created = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(accessToken))
      .expect(201);
    expect(created.body.status).toBe('in_progress');
    expect(created.body.questionCount).toBe(27);
    const sessionId = created.body.id as string;

    const first = await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: answersOf(range(1, 7)) })
      .expect(200);
    expect(first.body.answeredCount).toBe(7);

    const second = await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: answersOf(range(8, 14)) })
      .expect(200);
    expect(second.body.answeredCount).toBe(14);
    expect(second.body.answeredSeqs).toEqual(range(1, 14));

    const badSeq = await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: answersOf([99]) })
      .expect(400);
    expect(String(badSeq.body.message)).toContain('题序不属于当前量表');

    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: [{ seq: 1, value: 6 }] })
      .expect(400);
  });

  it('缺项提交 → 400 并给出缺失题序；补全后提交成功且结果冻结', async () => {
    const { accessToken } = await login(PHONE);
    await grantHealth(accessToken);
    const created = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(accessToken))
      .expect(201);
    const sessionId = created.body.id as string;

    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: answersOf(range(1, 14)) })
      .expect(200);

    const blocked = await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/submit`)
      .set(as(accessToken))
      .expect(400);
    expect(String(blocked.body.message)).toContain('缺少题序');
    expect(String(blocked.body.message)).toContain('15');

    const stillOpen = await request(app.getHttpServer())
      .get(`/v1/assessments/${sessionId}`)
      .set(as(accessToken))
      .expect(200);
    expect(stillOpen.body.status).toBe('in_progress');

    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: answersOf(range(15, 27)) })
      .expect(200);

    const submitted = await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/submit`)
      .set(as(accessToken))
      .expect(200);
    expect(submitted.body.status).toBe('submitted');
    expect(submitted.body.conclusion).toContain('主体质');
    expect(submitted.body.result.dimensions).toHaveLength(9);

    // 幂等：重复提交返回同一结果，提交时间不变
    const replay = await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/submit`)
      .set(as(accessToken))
      .expect(200);
    expect(replay.body.result).toEqual(submitted.body.result);
    expect(replay.body.submittedAt).toBe(submitted.body.submittedAt);

    const stored = await request(app.getHttpServer())
      .get(`/v1/assessments/${sessionId}/result`)
      .set(as(accessToken))
      .expect(200);
    expect(stored.body.result).toEqual(submitted.body.result);

    const row = await prisma.assessmentSession.findUnique({ where: { id: sessionId } });
    expect(row?.status).toBe('submitted');
    expect(row?.result).not.toBeNull();
  });

  it('已提交会话不能再改作答（409）', async () => {
    const { accessToken } = await login(PHONE);
    await grantHealth(accessToken);
    const created = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(accessToken))
      .expect(201);
    const sessionId = created.body.id as string;

    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: answersOf(range(1, 27)) })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/submit`)
      .set(as(accessToken))
      .expect(200);

    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: answersOf([1]) })
      .expect(409);
  });

  it('只能访问本人会话（他人 404）', async () => {
    const { accessToken } = await login(PHONE);
    await grantHealth(accessToken);
    const created = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(accessToken))
      .expect(201);
    const sessionId = created.body.id as string;

    const other = await login(OTHER_PHONE);
    await grantHealth(other.accessToken);

    await request(app.getHttpServer())
      .get(`/v1/assessments/${sessionId}`)
      .set(as(other.accessToken))
      .expect(404);
    await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/submit`)
      .set(as(other.accessToken))
      .expect(404);
  });

  it('账号导出包含健康/评测数据域（sections.assessments）', async () => {
    const { accessToken } = await login(PHONE);
    await grantHealth(accessToken);
    const created = await request(app.getHttpServer())
      .post('/v1/assessments')
      .set(as(accessToken))
      .expect(201);
    const sessionId = created.body.id as string;
    await request(app.getHttpServer())
      .put(`/v1/assessments/${sessionId}/answers`)
      .set(as(accessToken))
      .send({ answers: answersOf(range(1, 27)) })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/v1/assessments/${sessionId}/submit`)
      .set(as(accessToken))
      .expect(200);

    const exported = await request(app.getHttpServer())
      .get('/v1/account/export')
      .set(as(accessToken))
      .expect(200);
    const assessments = exported.body.sections.assessments as Array<{
      id: string;
      status: string;
      result: unknown;
    }>;
    expect(assessments.length).toBeGreaterThanOrEqual(1);
    const target = assessments.find((item) => item.id === sessionId);
    expect(target?.status).toBe('submitted');
    expect(target?.result).not.toBeNull();
  });
});
