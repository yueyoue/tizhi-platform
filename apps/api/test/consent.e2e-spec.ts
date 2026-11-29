import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/common/prisma.service';
import { authTokenSecret } from '../src/config/env';
import { AccessTokenGuard } from '../src/modules/auth/access-token.guard';
import { AuthUser } from '../src/modules/auth/current-user.decorator';
import { AUTH_SECRET, TokenService } from '../src/modules/auth/token.service';
import { ConsentService } from '../src/modules/consent/consent.service';
import { HealthConsentGuard } from '../src/modules/consent/health-consent.guard';

/**
 * 评测接口探针（仅测试内挂载）：证明「未单独同意健康数据 → 评测类接口 403」。
 * 真实评测路由在 T2.4 接入，接入时使用同一 HealthConsentGuard，不改守卫语义。
 */
@Controller('assessment-probe')
class AssessmentProbeController {
  @Get()
  @UseGuards(AccessTokenGuard, HealthConsentGuard)
  probe(@AuthUser() user: { userId: string }): { userId: string } {
    return { userId: user.userId };
  }
}

const PHONES = ['13966660001', '13966660002', '13966660003'];
const DEVICE = 'device-e2e-t13';

describe('协议与同意（T1.3 验收）', () => {
  let app: INestApplication;
  let probeApp: INestApplication;
  let prisma: PrismaClient;

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();

    const moduleRef = await Test.createTestingModule({
      controllers: [AssessmentProbeController],
      providers: [
        PrismaService,
        ConsentService,
        TokenService,
        AccessTokenGuard,
        HealthConsentGuard,
        { provide: AUTH_SECRET, useValue: authTokenSecret() },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ],
    }).compile();
    probeApp = moduleRef.createNestApplication();
    probeApp.setGlobalPrefix('v1');
    await probeApp.init();
  });

  afterAll(async () => {
    const identities = await prisma.identity.findMany({
      where: { externalId: { in: PHONES } },
      select: { userId: true },
    });
    const userIds = identities.map((identity) => identity.userId);
    await prisma.consentRecord.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.identity.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    // 用例内临时发布的版本（seed 只有 1.0.0）
    await prisma.agreementVersion.deleteMany({ where: { version: '1.0.1-test' } });
    await prisma.$disconnect();
    await probeApp.close();
    await app.close();
  });

  async function login(phone: string): Promise<{ userId: string; accessToken: string }> {
    const code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
    await prisma.smsCode.create({
      data: { phone, code, expiresAt: new Date(Date.now() + 300_000) },
    });
    const res = await request(app.getHttpServer())
      .post('/v1/auth/sms/login')
      .send({ phone, code, deviceId: DEVICE })
      .expect(200);
    return { userId: res.body.userId, accessToken: res.body.accessToken };
  }

  function grant(accessToken: string, items: { code: string; version: string }[]) {
    return request(app.getHttpServer())
      .post('/v1/consents/grant')
      .set('authorization', `Bearer ${accessToken}`)
      .send({ items });
  }

  function status(accessToken: string) {
    return request(app.getHttpServer())
      .get('/v1/consents/status')
      .set('authorization', `Bearer ${accessToken}`);
  }

  it('协议清单公开可读；健康数据标记为需单独同意', async () => {
    const res = await request(app.getHttpServer()).get('/v1/consents/agreements').expect(200);
    expect(res.body.items.map((item: { code: string }) => item.code)).toEqual([
      'privacy_policy',
      'user_agreement',
      'health_data',
    ]);
    const health = res.body.items.find((item: { code: string }) => item.code === 'health_data');
    expect(health.version).toBe('1.0.0');
    expect(health.requiresSeparateConsent).toBe(true);
  });

  it('未登录访问同意状态/授予同意 → 401', async () => {
    await request(app.getHttpServer()).get('/v1/consents/status').expect(401);
    await request(app.getHttpServer())
      .post('/v1/consents/grant')
      .send({ items: [{ code: 'privacy_policy', version: '1.0.0' }] })
      .expect(401);
  });

  it('授予隐私政策同意 → 状态 granted；重复提交幂等', async () => {
    const { userId, accessToken } = await login(PHONES[0]);

    const granted = await grant(accessToken, [{ code: 'privacy_policy', version: '1.0.0' }]).expect(
      200,
    );
    const privacy = granted.body.items.find(
      (item: { code: string }) => item.code === 'privacy_policy',
    );
    expect(privacy.status).toBe('granted');
    expect(privacy.consentedVersion).toBe('1.0.0');

    await grant(accessToken, [{ code: 'privacy_policy', version: '1.0.0' }]).expect(200);
    const count = await prisma.consentRecord.count({
      where: { userId, code: 'privacy_policy' },
    });
    expect(count).toBe(1);

    const listed = await status(accessToken).expect(200);
    expect(
      listed.body.items.find((item: { code: string }) => item.code === 'privacy_policy').status,
    ).toBe('granted');
  });

  it('健康数据与隐私政策打包提交 → 400（单独同意）', async () => {
    const { accessToken } = await login(PHONES[0]);
    const res = await grant(accessToken, [
      { code: 'privacy_policy', version: '1.0.0' },
      { code: 'health_data', version: '1.0.0' },
    ]).expect(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(String(res.body.message)).toContain('单独');
  });

  it('提交过期版本 → 409', async () => {
    const { accessToken } = await login(PHONES[0]);
    const res = await grant(accessToken, [{ code: 'privacy_policy', version: '0.9.0' }]).expect(
      409,
    );
    expect(res.body.code).toBe('CONFLICT');
  });

  it('未单独同意健康数据 → 评测接口 403；单独同意后放行；撤回后再次 403', async () => {
    const { userId, accessToken } = await login(PHONES[1]);

    const denied = await request(probeApp.getHttpServer())
      .get('/v1/assessment-probe')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(403);
    expect(denied.body.code).toBe('FORBIDDEN');

    await grant(accessToken, [{ code: 'health_data', version: '1.0.0' }]).expect(200);
    await request(probeApp.getHttpServer())
      .get('/v1/assessment-probe')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(200);

    const revoked = await request(app.getHttpServer())
      .post('/v1/consents/revoke')
      .set('authorization', `Bearer ${accessToken}`)
      .send({ code: 'health_data' })
      .expect(200);
    expect(revoked.body.revoked).toBe(1);

    await request(probeApp.getHttpServer())
      .get('/v1/assessment-probe')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(403);

    // 撤回留痕：记录仍在库内，只是 revoked_at 非空（不物理删除）
    const rows = await prisma.consentRecord.findMany({
      where: { userId, code: 'health_data' },
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].revokedAt).not.toBeNull();
  });

  it('协议升版后旧同意标记为 outdated；按新版本重新同意后恢复 granted', async () => {
    const { accessToken } = await login(PHONES[2]);
    await grant(accessToken, [{ code: 'user_agreement', version: '1.0.0' }]).expect(200);

    await prisma.agreementVersion.create({
      data: {
        code: 'user_agreement',
        version: '1.0.1-test',
        title: '用户协议（测试新版）',
        requiresSeparateConsent: false,
        effectiveAt: new Date(Date.now() - 1000),
      },
    });

    let listed = await status(accessToken).expect(200);
    expect(
      listed.body.items.find((item: { code: string }) => item.code === 'user_agreement').status,
    ).toBe('outdated');

    await grant(accessToken, [{ code: 'user_agreement', version: '1.0.0' }]).expect(409);
    await grant(accessToken, [{ code: 'user_agreement', version: '1.0.1-test' }]).expect(200);

    listed = await status(accessToken).expect(200);
    expect(
      listed.body.items.find((item: { code: string }) => item.code === 'user_agreement').status,
    ).toBe('granted');
  });
});
