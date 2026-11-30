import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Payment } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import { canTransition, statusLabel } from '../order/order-state';
import { paymentCreateSchema, paymentMockResultSchema, parsePaymentBody } from './dto/payment.dto';
import { PAYMENT_PROVIDER, PaymentProvider } from './payment-provider';

export interface PaymentView {
  payment: Payment;
  orderNo: string;
}

/**
 * 支付（T3.5，需求 §4.3.1；安全验收 S1/S8）。
 *
 * - S1：支付金额 = 订单 `totalAmountCents`，请求体里的金额字段被 schema 丢弃；
 * - 同一订单同时只保留一张 pending 支付单（重复发起返回同一张）；失败后可重新发起新支付单；
 * - Mock 结果注入只在 mock 通道开放（CI 与本地）；成功时事务内同时改支付单与订单（走状态机白名单）；
 * - owner 校验失败先写 denied 审计再 403。
 */
@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async create(userId: string, body: unknown, ctx: AuditContext): Promise<PaymentView> {
    const parsed = parsePaymentBody(paymentCreateSchema, body);
    const order = await this.requireOrder(parsed.orderId);
    if (order.userId !== userId) {
      await this.deny('payment.create', order.id, userId, ctx);
      throw new ForbiddenException('无权访问该订单');
    }
    if (order.status !== 'pending_payment') {
      throw new ConflictException(`订单当前状态「${statusLabel(order.status)}」不可支付`);
    }

    const existing = await this.prisma.payment.findFirst({
      where: { orderId: order.id, status: 'pending' },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) {
      return { payment: existing, orderNo: order.orderNo };
    }

    const created = await this.prisma.payment.create({
      data: {
        paymentNo: buildPaymentNo(),
        orderId: order.id,
        userId,
        channel: this.provider.name === 'wechat' ? 'wechat' : 'mock',
        tradeType: parsed.tradeType,
        openId: parsed.openId ?? null,
        // S1：金额只取订单，不接受客户端传入
        amountCents: order.totalAmountCents,
        status: 'pending',
      },
    });

    try {
      const result = await this.provider.createPayment({
        paymentNo: created.paymentNo,
        amountCents: created.amountCents,
        subject: `订单 ${order.orderNo}`,
        tradeType: parsed.tradeType,
        openId: parsed.openId,
      });
      const updated = await this.prisma.payment.update({
        where: { id: created.id },
        data: {
          providerTradeNo: result.providerTradeNo,
          payParams: result.payParams as Prisma.InputJsonValue,
        },
      });
      await this.audit.record({
        actorId: userId,
        actorRole: null,
        action: 'payment.create',
        resource: 'payment',
        resourceId: updated.id,
        result: 'success',
        method: ctx.method,
        path: ctx.path,
        ip: ctx.ip,
        userAgent: ctx.userAgent,
        after: {
          paymentNo: updated.paymentNo,
          orderId: order.id,
          amountCents: updated.amountCents,
          tradeType: updated.tradeType,
        },
      });
      return { payment: updated, orderNo: order.orderNo };
    } catch (error) {
      // 通道下单失败：支付单落 failed（保留可追溯记录），错误原样抛给客户端
      await this.prisma.payment.update({
        where: { id: created.id },
        data: {
          status: 'failed',
          failReason: error instanceof Error ? error.message.slice(0, 200) : '支付通道异常',
        },
      });
      throw error;
    }
  }

  async get(userId: string, id: string, ctx: AuditContext): Promise<PaymentView> {
    const payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment) {
      throw new NotFoundException('支付单不存在');
    }
    if (payment.userId !== userId) {
      await this.deny('payment.read', id, userId, ctx);
      throw new ForbiddenException('无权访问该支付单');
    }
    const order = await this.requireOrder(payment.orderId);
    return { payment, orderNo: order.orderNo };
  }

  /** Mock 结果注入：仅 mock 通道；success 推进订单已支付，fail 保留待支付（可重试） */
  async mockResult(
    userId: string,
    id: string,
    body: unknown,
    ctx: AuditContext,
  ): Promise<PaymentView> {
    if (this.provider.name !== 'mock') {
      throw new ForbiddenException('仅 Mock 支付通道支持模拟支付结果');
    }
    const parsed = parsePaymentBody(paymentMockResultSchema, body);
    const payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment) {
      throw new NotFoundException('支付单不存在');
    }
    if (payment.userId !== userId) {
      await this.deny('payment.mock', id, userId, ctx);
      throw new ForbiddenException('无权访问该支付单');
    }
    if (payment.status !== 'pending') {
      throw new ConflictException(`支付单当前状态「${payment.status}」不可变更`);
    }

    const order = await this.requireOrder(payment.orderId);

    if (parsed.result === 'success') {
      if (!canTransition(order.status, 'paid')) {
        throw new ConflictException(`订单当前状态「${statusLabel(order.status)}」不可支付`);
      }
      await this.prisma.$transaction(async (tx) => {
        const paid = await tx.payment.updateMany({
          where: { id, status: 'pending' },
          data: { status: 'succeeded', paidAt: new Date() },
        });
        if (paid.count === 0) {
          throw new ConflictException('支付单状态已变化，请刷新后重试');
        }
        const orderPaid = await tx.order.updateMany({
          where: { id: order.id, status: 'pending_payment' },
          data: { status: 'paid', paidAt: new Date() },
        });
        if (orderPaid.count === 0) {
          throw new ConflictException('订单状态已变化，请刷新后重试');
        }
      });
      await this.audit.record({
        actorId: userId,
        actorRole: null,
        action: 'payment.succeeded',
        resource: 'payment',
        resourceId: id,
        result: 'success',
        method: ctx.method,
        path: ctx.path,
        ip: ctx.ip,
        userAgent: ctx.userAgent,
        before: { status: 'pending' },
        after: { status: 'succeeded', orderId: order.id },
      });
    } else {
      await this.prisma.payment.update({
        where: { id },
        data: { status: 'failed', failReason: parsed.reason?.trim() || 'Mock 支付失败' },
      });
      await this.audit.record({
        actorId: userId,
        actorRole: null,
        action: 'payment.failed',
        resource: 'payment',
        resourceId: id,
        result: 'success',
        method: ctx.method,
        path: ctx.path,
        ip: ctx.ip,
        userAgent: ctx.userAgent,
        before: { status: 'pending' },
        after: { status: 'failed' },
      });
    }

    return this.get(userId, id, ctx);
  }

  private async requireOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    return order;
  }

  private async deny(
    action: string,
    resourceId: string,
    userId: string,
    ctx: AuditContext,
  ): Promise<void> {
    await this.audit.record({
      actorId: userId,
      actorRole: null,
      action,
      resource: 'payment',
      resourceId,
      result: 'denied',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
  }
}

/** 支付单号：PAY + yyyyMMddHHmmss + 4 位随机（唯一索引兜底） */
function buildPaymentNo(now = new Date()): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  return `PAY${stamp}${pad(Math.floor(Math.random() * 10_000), 4)}`;
}
