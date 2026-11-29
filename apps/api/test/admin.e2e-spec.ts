import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const ADMIN_PHONE = '13933330001';
const OPS_PHONE = '13933330002';
const NOBODY_PHONE = '13933330003';
const PHONES = [ADMIN_PHONE, OPS_PHONE, NOBODY_PHONE];
const DEVICE = 'device-e2e-t15';

describe('RBAC 与审计（T1.5 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];

  let admin: { userId: string; accessToken: string };
  let ops: { userId: string; accessToken: string };
  let nobody: { userId: string; accessToken: string };

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();

    admin = await login(ADMIN_PHONE);
    ops = await login(OPS_PHONE);
    nobody = await login(NOBODY_PHONE);

    // 引导系统管理员（真实流程由运维初始化；后续指派都走接口）
    await prisma.adminAssignment.create({
      data: { userId: admin.userId, role: 'system_admin', grantedBy: 'bootstrap' },
    });
  });

  afterAll(async () => {
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.consentRecord.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.deletionRequest.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    // 审计日志按设计不可删除（append-only），不做清理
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

  async function lastAudit(where: { actorId?: string; action?: string }) {
    return prisma.auditLog.findFirst({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  it('未登录访问后台接口 → 401', async () => {
    await request(app.getHttpServer()).get('/v1/admin/me').expect(401);
    await request(app.getHttpServer()).get('/v1/admin/audit-logs').expect(401);
  });

  it('未分配后台角色的用户 → 403，并写入 denied 审计', async () => {
    const denied = await request(app.getHttpServer())
      .get('/v1/admin/me')
      .set(as(nobody.accessToken))
      .expect(403);
    expect(denied.body.code).toBe('FORBIDDEN');

    const log = await lastAudit({ actorId: nobody.userId });
    expect(log).not.toBeNull();
    expect(log?.result).toBe('denied');
    expect(log?.action).toBe('admin.access');
    expect(log?.resource).toBe('system');
    expect(log?.method).toBe('GET');
    expect(log?.path).toContain('/v1/admin/me');
    expect(log?.actorRole).toBeNull();

    // T1.6：用户列表同样要求后台角色
    await request(app.getHttpServer())
      .get('/v1/admin/users')
      .set(as(nobody.accessToken))
      .expect(403);
  });

  it('系统管理员：/admin/me 返回角色与权限位；/admin/roles 返回完整矩阵', async () => {
    const me = await request(app.getHttpServer())
      .get('/v1/admin/me')
      .set(as(admin.accessToken))
      .expect(200);
    expect(me.body.role).toBe('system_admin');
    expect(me.body.permissions).toContain('audit:read');
    expect(me.body.permissions).toContain('system:config');
    expect(me.body.permissions).not.toContain('health:read');

    const roles = await request(app.getHttpServer())
      .get('/v1/admin/roles')
      .set(as(admin.accessToken))
      .expect(200);
    expect(roles.body.items).toHaveLength(7);
    const opsPolicy = roles.body.items.find(
      (item: { role: string }) => item.role === 'platform_ops',
    );
    expect(opsPolicy.permissions).toContain('product:write');
    expect(opsPolicy.permissions).not.toContain('finance:read');
  });

  it('系统管理员指派运营角色 → 成功并记录前后值审计', async () => {
    const res = await request(app.getHttpServer())
      .put(`/v1/admin/users/${ops.userId}/role`)
      .set(as(admin.accessToken))
      .send({ role: 'platform_ops' })
      .expect(200);
    expect(res.body).toEqual({ userId: ops.userId, role: 'platform_ops' });

    const log = await lastAudit({ action: 'system.role.assign' });
    expect(log?.result).toBe('success');
    expect(log?.actorId).toBe(admin.userId);
    expect(log?.actorRole).toBe('system_admin');
    expect(log?.resourceId).toBe(ops.userId);
    expect(log?.before).toEqual({ role: null });
    expect(log?.after).toEqual({ role: 'platform_ops' });
  });

  it('运营越权：改角色 / 查审计 / 查角色矩阵一律 403，且逐次写入 denied 审计', async () => {
    const me = await request(app.getHttpServer())
      .get('/v1/admin/me')
      .set(as(ops.accessToken))
      .expect(200);
    expect(me.body.role).toBe('platform_ops');

    const deniedCountBefore = await prisma.auditLog.count({
      where: { result: 'denied', actorId: ops.userId },
    });

    await request(app.getHttpServer())
      .put(`/v1/admin/users/${ops.userId}/role`)
      .set(as(ops.accessToken))
      .send({ role: 'system_admin' })
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/admin/audit-logs')
      .set(as(ops.accessToken))
      .expect(403);

    await request(app.getHttpServer()).get('/v1/admin/roles').set(as(ops.accessToken)).expect(403);

    const deniedCountAfter = await prisma.auditLog.count({
      where: { result: 'denied', actorId: ops.userId },
    });
    expect(deniedCountAfter - deniedCountBefore).toBe(3);

    const assignDenied = await lastAudit({ action: 'system.config' });
    expect(assignDenied?.result).toBe('denied');
    expect(assignDenied?.actorRole).toBe('platform_ops');
  });

  it('用户列表：手机号服务端脱敏，响应内无明文手机号（T1.6 验收）', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/admin/users?limit=50')
      .set(as(ops.accessToken))
      .expect(200);

    expect(res.body.total).toBeGreaterThan(0);
    const listed = res.body.items.find((item: { userId: string }) => item.userId === ops.userId);
    expect(listed.phoneMasked).toBe('139****0002');
    expect(listed.providers).toContain('phone');

    // 抓包口径：整个响应体不含任何明文手机号
    expect(JSON.stringify(res.body)).not.toMatch(/1[3-9]\d{9}/);
  });

  it('审计查询：管理员可读，支持按结果与资源筛选', async () => {
    const all = await request(app.getHttpServer())
      .get('/v1/admin/audit-logs?limit=10')
      .set(as(admin.accessToken))
      .expect(200);
    expect(all.body.total).toBeGreaterThan(0);
    expect(all.body.items.length).toBeLessThanOrEqual(10);
    expect(all.body.items[0].createdAt).toBeTruthy();

    const denied = await request(app.getHttpServer())
      .get('/v1/admin/audit-logs?result=denied&resource=system')
      .set(as(admin.accessToken))
      .expect(200);
    expect(denied.body.total).toBeGreaterThan(0);
    expect(
      denied.body.items.every(
        (item: { result: string; resource: string }) =>
          item.result === 'denied' && item.resource === 'system',
      ),
    ).toBe(true);
  });

  it('变更角色：审计记录 before=platform_ops / after=platform_cs；撤销后失去后台权限', async () => {
    await request(app.getHttpServer())
      .put(`/v1/admin/users/${ops.userId}/role`)
      .set(as(admin.accessToken))
      .send({ role: 'platform_cs' })
      .expect(200);

    const changed = await lastAudit({ action: 'system.role.assign' });
    expect(changed?.before).toEqual({ role: 'platform_ops' });
    expect(changed?.after).toEqual({ role: 'platform_cs' });

    const revoked = await request(app.getHttpServer())
      .put(`/v1/admin/users/${ops.userId}/role`)
      .set(as(admin.accessToken))
      .send({ role: null })
      .expect(200);
    expect(revoked.body.role).toBeNull();

    await request(app.getHttpServer()).get('/v1/admin/me').set(as(ops.accessToken)).expect(403);
  });

  it('指派不存在的用户 → 404', async () => {
    await request(app.getHttpServer())
      .put('/v1/admin/users/not-exist-user/role')
      .set(as(admin.accessToken))
      .send({ role: 'platform_ops' })
      .expect(404);
  });

  it('审计日志不可改、不可删（数据库触发器兜底）', async () => {
    await expect(
      prisma.auditLog.updateMany({ data: { result: 'denied' }, where: { result: 'success' } }),
    ).rejects.toThrow(/append-only/);
    await expect(prisma.auditLog.deleteMany({})).rejects.toThrow(/append-only/);

    const total = await prisma.auditLog.count();
    expect(total).toBeGreaterThan(0);
  });
});
