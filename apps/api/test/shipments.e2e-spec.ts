import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../src/app';

const OPS_PHONE = '13988883701';
const REVIEWER_PHONE = '13988883702';
const USER_A_PHONE = '13988883703';
const USER_B_PHONE = '13988883704';
const PHONES = [OPS_PHONE, REVIEWER_PHONE, USER_A_PHONE, USER_B_PHONE];
const DEVICE = 'device-e2e-t37';

/**
 * 发货与物流（T3.7 验收）。
 *
 * 硬验收：发货后订单状态与物流号可查。
 * 另覆盖：未登录 401、无 order:write 403、待支付发货 409、重复发货 409、
 * 重复物流单号 409（事务回滚订单仍为已支付）、用户查物流本人可查/他人 403 + 审计、未发货 404。
 */
describe('发货与物流（T3.7 验收）', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  let ops: { userId: string; accessToken: string };
  let reviewer: { userId: string; accessToken: string };
  let userA: { userId: string; accessToken: string };
  let userB: { userId: string; accessToken: string };

  let pendingOrderId = '';
  let paidOrderId = '';
  let secondPaidOrderId = '';
  const orderIds: string[] = [];
  let trackingNo = '';

  beforeAll(async () => {
    app = await createApp();
    prisma = new PrismaClient();
    ops = await login(OPS_PHONE);
    reviewer = await login(REVIEWER_PHONE);
    userA = await login(USER_A_PHONE);
    userB = await login(USER_B_PHONE);

    await prisma.adminAssignment.createMany({
      data: [
        { userId: ops.userId, role: 'platform_ops', grantedBy: 'bootstrap' },
        { userId: reviewer.userId, role: 'compliance_reviewer', grantedBy: 'bootstrap' },
      ],
    });

    const suffix = `${Date.now()}`;
    const receiver = {
      receiverName: '张三',
      receiverPhone: '13900000001',
      receiverAddress: '浙江省杭州市西湖区文三路 1 号',
    };
    const pending = await prisma.order.create({
      data: {
        orderNo: `T37-${suffix}-1`,
        userId: userA.userId,
        status: 'pending_payment',
        totalAmountCents: 1000,
        ...receiver,
      },
    });
    const paid = await prisma.order.create({
      data: {
        orderNo: `T37-${suffix}-2`,
        userId: userA.userId,
        status: 'paid',
        paidAt: new Date(),
        totalAmountCents: 2000,
        ...receiver,
      },
    });
    const secondPaid = await prisma.order.create({
      data: {
        orderNo: `T37-${suffix}-3`,
        userId: userA.userId,
        status: 'paid',
        paidAt: new Date(),
        totalAmountCents: 3000,
        ...receiver,
      },
    });
    pendingOrderId = pending.id;
    paidOrderId = paid.id;
    secondPaidOrderId = secondPaid.id;
    orderIds.push(pendingOrderId, paidOrderId, secondPaidOrderId);
    trackingNo = `SF${suffix.slice(-10)}`;
  });

  afterAll(async () => {
    await prisma.shipment.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.adminAssignment.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.identity.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.smsCode.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.smsSendRecord.deleteMany({ where: { phone: { in: PHONES } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('未登录 401；无 order:write 的后台角色 403', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${paidOrderId}/ship`)
      .send({ carrier: 'SF', trackingNo })
      .expect(401);

    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${paidOrderId}/ship`)
      .set(as(reviewer.accessToken))
      .send({ carrier: 'SF', trackingNo })
      .expect(403);
  });

  it('待支付订单不可发货（状态机单控）', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${pendingOrderId}/ship`)
      .set(as(ops.accessToken))
      .send({ carrier: 'SF', trackingNo })
      .expect(409);
  });

  it('发货（硬验收）：订单变已发货 + 发货单/物流号可查', async () => {
    const shipped = await request(app.getHttpServer())
      .post(`/v1/admin/orders/${paidOrderId}/ship`)
      .set(as(ops.accessToken))
      .send({ carrier: 'SF', carrierName: '顺丰速运', trackingNo })
      .expect(201);

    expect(shipped.body.shipmentNo).toMatch(/^SHP\d{18}$/);
    expect(shipped.body.trackingNo).toBe(trackingNo);
    expect(shipped.body.status).toBe('shipped');
    expect(shipped.body.carrierName).toBe('顺丰速运');

    const order = await prisma.order.findUnique({ where: { id: paidOrderId } });
    expect(order?.status).toBe('shipped');
    expect(order?.shippedAt).not.toBeNull();

    const list = await request(app.getHttpServer())
      .get(`/v1/admin/orders/${paidOrderId}/shipments`)
      .set(as(ops.accessToken))
      .expect(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0].trackingNo).toBe(trackingNo);

    const audit = await prisma.auditLog.findFirst({
      where: { action: 'shipment.create', resourceId: shipped.body.id, result: 'success' },
    });
    expect(audit).not.toBeNull();
  });

  it('重复发货被拒（已发货订单 / 已存在发货单）', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${paidOrderId}/ship`)
      .set(as(ops.accessToken))
      .send({ carrier: 'SF', trackingNo: `${trackingNo}X` })
      .expect(409);
  });

  it('同一承运商下物流单号不可重复；失败时事务回滚（订单仍为已支付）', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/orders/${secondPaidOrderId}/ship`)
      .set(as(ops.accessToken))
      .send({ carrier: 'SF', trackingNo })
      .expect(409);

    const order = await prisma.order.findUnique({ where: { id: secondPaidOrderId } });
    expect(order?.status).toBe('paid');
  });

  it('用户查物流：本人可查（状态 + 事件流），他人 403 且写 denied 审计，未发货 404', async () => {
    const logistics = await request(app.getHttpServer())
      .get(`/v1/orders/${paidOrderId}/logistics`)
      .set(as(userA.accessToken))
      .expect(200);
    expect(logistics.body.shipment.trackingNo).toBe(trackingNo);
    expect(logistics.body.status).toBe('in_transit');
    expect(logistics.body.events.length).toBeGreaterThanOrEqual(2);
    expect(logistics.body.events[0].description).toContain('揽收');

    await request(app.getHttpServer())
      .get(`/v1/orders/${paidOrderId}/logistics`)
      .set(as(userB.accessToken))
      .expect(403);

    const denied = await prisma.auditLog.findFirst({
      where: { actorId: userB.userId, action: 'shipment.read', result: 'denied' },
    });
    expect(denied).not.toBeNull();

    await request(app.getHttpServer())
      .get(`/v1/orders/${pendingOrderId}/logistics`)
      .set(as(userA.accessToken))
      .expect(404);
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
