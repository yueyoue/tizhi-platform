import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { loadEnv } from '../../config/env';
import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import { canTransition, statusLabel } from '../order/order-state';
import { PAYMENT_PROVIDER, PaymentProvider } from './payment-provider';
import { parseCallbackBody, mockCallbackSchema } from './dto/payment-callback.dto';
import type { WechatCallbackHeaders, WechatEncryptedResource } from './wechat-callback.verifier';
import { WECHAT_CALLBACK_VERIFIER, WechatCallbackVerifier } from './wechat-callback.verifier';

export interface CallbackAck {
  code: 'SUCCESS';
}

type PaymentRow = {
  id: string;
  paymentNo: string;
  orderId: string;
  amountCents: number;
  status: string;
  providerTradeNo: string | null;
};

/**
 * 支付回调（T3.6，安全验收 S2）。
 *
 * 幂等是核心：支付单已 succeeded/failed 时重复回调只记 `duplicate` 日志并回 SUCCESS，
 * 不再改支付单、订单与 paidAt；状态推进仍走订单状态机白名单 + 条件更新。
 * 每次回调都落 `payment_callback_logs`（原始报文 / 验签结果 / 结果分类），便于对账与追责。
 */
@Injectable()
export class PaymentCallbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
    @Inject(WECHAT_CALLBACK_VERIFIER) private readonly verifier: WechatCallbackVerifier,
  ) {}

  async handleWechat(
    headers: WechatCallbackHeaders,
    rawBody: string,
    ctx: AuditContext,
  ): Promise<CallbackAck> {
    if (this.provider.name !== 'wechat') {
      await this.log({
        source: 'wechat',
        rawBody,
        signatureVerified: false,
        result: 'rejected',
        reason: '当前支付通道为 mock，未启用微信回调',
      });
      throw new BadRequestException('当前支付通道为 mock，未启用微信回调');
    }

    const env = loadEnv();
    if (!env.WECHAT_CERT_PEM || !env.WECHAT_API_V3_KEY) {
      await this.log({
        source: 'wechat',
        rawBody,
        signatureVerified: false,
        result: 'rejected',
        reason: '微信回调未配置 WECHAT_CERT_PEM / WECHAT_API_V3_KEY',
      });
      throw new ServiceUnavailableException('微信回调未配置证书或 APIv3 密钥');
    }

    try {
      this.verifier.verify(headers, rawBody);
    } catch (error) {
      await this.log({
        source: 'wechat',
        rawBody,
        signatureVerified: false,
        result: 'rejected',
        reason: error instanceof Error ? error.message.slice(0, 200) : '验签失败',
      });
      throw error;
    }

    const event = parseJsonObject(rawBody);
    const eventType = String(event.event_type ?? '');
    if (eventType !== 'TRANSACTION.SUCCESS') {
      await this.log({
        source: 'wechat',
        rawBody,
        signatureVerified: true,
        result: 'rejected',
        reason: `忽略非成功事件 ${eventType || 'unknown'}`,
      });
      return { code: 'SUCCESS' };
    }

    const resource = event.resource as WechatEncryptedResource | undefined;
    if (!resource?.ciphertext || !resource?.nonce) {
      await this.log({
        source: 'wechat',
        rawBody,
        signatureVerified: true,
        result: 'rejected',
        reason: '回调缺少 resource.ciphertext / nonce',
      });
      throw new BadRequestException('微信回调缺少 resource');
    }

    let transaction: Record<string, unknown>;
    try {
      transaction = this.verifier.decryptResource(resource, env.WECHAT_API_V3_KEY);
    } catch (error) {
      await this.log({
        source: 'wechat',
        rawBody,
        signatureVerified: true,
        result: 'rejected',
        reason: error instanceof Error ? error.message.slice(0, 200) : '解密失败',
      });
      throw error;
    }

    const paymentNo = String(transaction.out_trade_no ?? '');
    const transactionId = transaction.transaction_id
      ? String(transaction.transaction_id)
      : undefined;
    const amountCents = Number(
      (transaction.amount as { total?: number } | undefined)?.total ?? NaN,
    );
    if (!paymentNo) {
      await this.log({
        source: 'wechat',
        rawBody,
        signatureVerified: true,
        result: 'rejected',
        reason: '回调缺少 out_trade_no',
      });
      throw new BadRequestException('微信回调缺少 out_trade_no');
    }

    const payment = await this.prisma.payment.findUnique({ where: { paymentNo } });
    if (!payment) {
      await this.log({
        source: 'wechat',
        paymentNo,
        rawBody,
        signatureVerified: true,
        result: 'rejected',
        reason: '支付单不存在',
        amountCents: Number.isFinite(amountCents) ? amountCents : undefined,
      });
      throw new NotFoundException('支付单不存在');
    }
    if (!Number.isFinite(amountCents) || amountCents !== payment.amountCents) {
      await this.log({
        source: 'wechat',
        paymentNo,
        providerTradeNo: transactionId ?? null,
        rawBody,
        signatureVerified: true,
        result: 'rejected',
        reason: `回调金额 ${amountCents} 与支付单 ${payment.amountCents} 不一致`,
        amountCents: Number.isFinite(amountCents) ? amountCents : undefined,
      });
      throw new BadRequestException('回调金额与支付单不一致');
    }

    const tradeState = String(transaction.trade_state ?? '');
    if (tradeState === 'SUCCESS') {
      return this.applySuccess(payment, transactionId, 'wechat', rawBody, ctx);
    }
    if (tradeState === 'CLOSED' || tradeState === 'PAYERROR' || tradeState === 'REVOKED') {
      return this.applyFailure(
        payment,
        `微信交易状态 ${tradeState}`,
        'wechat',
        rawBody,
        transactionId,
        ctx,
      );
    }

    await this.log({
      source: 'wechat',
      paymentNo,
      providerTradeNo: transactionId ?? null,
      rawBody,
      signatureVerified: true,
      result: 'rejected',
      reason: `忽略非终态 ${tradeState || 'unknown'}`,
      amountCents: payment.amountCents,
    });
    return { code: 'SUCCESS' };
  }

  async handleMock(body: unknown, ctx: AuditContext): Promise<CallbackAck> {
    if (this.provider.name !== 'mock') {
      throw new BadRequestException('仅 Mock 通道开放模拟回调');
    }
    const parsed = parseCallbackBody(mockCallbackSchema, body);
    const rawBody = JSON.stringify(body ?? {});
    const payment = await this.prisma.payment.findUnique({
      where: { paymentNo: parsed.paymentNo },
    });
    if (!payment) {
      await this.log({
        source: 'mock',
        paymentNo: parsed.paymentNo,
        rawBody,
        signatureVerified: false,
        result: 'rejected',
        reason: '支付单不存在',
        amountCents: parsed.amountCents,
      });
      throw new NotFoundException('支付单不存在');
    }
    if (parsed.amountCents !== undefined && parsed.amountCents !== payment.amountCents) {
      await this.log({
        source: 'mock',
        paymentNo: parsed.paymentNo,
        rawBody,
        signatureVerified: false,
        result: 'rejected',
        reason: `回调金额 ${parsed.amountCents} 与支付单 ${payment.amountCents} 不一致`,
        amountCents: parsed.amountCents,
      });
      throw new BadRequestException('回调金额与支付单不一致');
    }

    if (parsed.result === 'success') {
      return this.applySuccess(payment, parsed.transactionId, 'mock', rawBody, ctx);
    }
    return this.applyFailure(
      payment,
      parsed.reason ?? 'Mock 回调失败',
      'mock',
      rawBody,
      parsed.transactionId,
      ctx,
    );
  }

  private async applySuccess(
    payment: PaymentRow,
    providerTradeNo: string | undefined,
    source: 'wechat' | 'mock',
    rawBody: string,
    ctx: AuditContext,
  ): Promise<CallbackAck> {
    if (payment.status === 'succeeded') {
      await this.log({
        source,
        paymentNo: payment.paymentNo,
        providerTradeNo: providerTradeNo ?? payment.providerTradeNo,
        rawBody,
        signatureVerified: source === 'wechat',
        result: 'duplicate',
        amountCents: payment.amountCents,
      });
      return { code: 'SUCCESS' };
    }
    if (payment.status !== 'pending') {
      await this.log({
        source,
        paymentNo: payment.paymentNo,
        providerTradeNo: providerTradeNo ?? null,
        rawBody,
        signatureVerified: source === 'wechat',
        result: 'rejected',
        reason: `支付单状态 ${payment.status} 不可置为成功`,
        amountCents: payment.amountCents,
      });
      throw new ConflictException(`支付单当前状态「${payment.status}」不可支付`);
    }

    const order = await this.prisma.order.findUnique({ where: { id: payment.orderId } });
    if (!order) {
      await this.log({
        source,
        paymentNo: payment.paymentNo,
        rawBody,
        signatureVerified: source === 'wechat',
        result: 'error',
        reason: '订单不存在',
        amountCents: payment.amountCents,
      });
      throw new NotFoundException('订单不存在');
    }
    if (!canTransition(order.status, 'paid')) {
      await this.log({
        source,
        paymentNo: payment.paymentNo,
        rawBody,
        signatureVerified: source === 'wechat',
        result: 'rejected',
        reason: `订单状态「${statusLabel(order.status)}」不可支付`,
        amountCents: payment.amountCents,
      });
      throw new ConflictException(`订单当前状态「${statusLabel(order.status)}」不可支付`);
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        const paid = await tx.payment.updateMany({
          where: { id: payment.id, status: 'pending' },
          data: {
            status: 'succeeded',
            paidAt: new Date(),
            providerTradeNo: providerTradeNo ?? payment.providerTradeNo,
          },
        });
        if (paid.count === 0) {
          throw new ConflictException('支付单状态已变化');
        }
        const orderPaid = await tx.order.updateMany({
          where: { id: order.id, status: 'pending_payment' },
          data: { status: 'paid', paidAt: new Date() },
        });
        if (orderPaid.count === 0) {
          throw new ConflictException('订单状态已变化');
        }
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        const latest = await this.prisma.payment.findUnique({ where: { id: payment.id } });
        if (latest?.status === 'succeeded') {
          await this.log({
            source,
            paymentNo: payment.paymentNo,
            rawBody,
            signatureVerified: source === 'wechat',
            result: 'duplicate',
            reason: '并发回调已被另一请求处理',
            amountCents: payment.amountCents,
          });
          return { code: 'SUCCESS' };
        }
      }
      await this.log({
        source,
        paymentNo: payment.paymentNo,
        rawBody,
        signatureVerified: source === 'wechat',
        result: 'error',
        reason: error instanceof Error ? error.message.slice(0, 200) : '处理异常',
        amountCents: payment.amountCents,
      });
      throw error;
    }

    await this.log({
      source,
      paymentNo: payment.paymentNo,
      providerTradeNo: providerTradeNo ?? payment.providerTradeNo,
      rawBody,
      signatureVerified: source === 'wechat',
      result: 'applied',
      amountCents: payment.amountCents,
    });
    await this.audit.record({
      actorId: null,
      actorRole: 'payment_callback',
      action: 'payment.callback',
      resource: 'payment',
      resourceId: payment.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      after: { status: 'succeeded', source, amountCents: payment.amountCents },
    });
    return { code: 'SUCCESS' };
  }

  private async applyFailure(
    payment: PaymentRow,
    reason: string,
    source: 'wechat' | 'mock',
    rawBody: string,
    providerTradeNo: string | undefined,
    _ctx: AuditContext,
  ): Promise<CallbackAck> {
    if (payment.status === 'failed') {
      await this.log({
        source,
        paymentNo: payment.paymentNo,
        providerTradeNo: providerTradeNo ?? payment.providerTradeNo,
        rawBody,
        signatureVerified: source === 'wechat',
        result: 'duplicate',
        amountCents: payment.amountCents,
      });
      return { code: 'SUCCESS' };
    }
    if (payment.status !== 'pending') {
      await this.log({
        source,
        paymentNo: payment.paymentNo,
        providerTradeNo: providerTradeNo ?? null,
        rawBody,
        signatureVerified: source === 'wechat',
        result: 'rejected',
        reason: `支付单状态 ${payment.status} 不可置为失败`,
        amountCents: payment.amountCents,
      });
      throw new ConflictException(`支付单当前状态「${payment.status}」不可变更`);
    }

    const updated = await this.prisma.payment.updateMany({
      where: { id: payment.id, status: 'pending' },
      data: { status: 'failed', failReason: reason.slice(0, 200) },
    });
    if (updated.count === 0) {
      await this.log({
        source,
        paymentNo: payment.paymentNo,
        rawBody,
        signatureVerified: source === 'wechat',
        result: 'duplicate',
        reason: '并发回调已被另一请求处理',
        amountCents: payment.amountCents,
      });
      return { code: 'SUCCESS' };
    }

    await this.log({
      source,
      paymentNo: payment.paymentNo,
      providerTradeNo: providerTradeNo ?? payment.providerTradeNo,
      rawBody,
      signatureVerified: source === 'wechat',
      result: 'applied',
      reason,
      amountCents: payment.amountCents,
    });
    return { code: 'SUCCESS' };
  }

  private async log(entry: {
    source: 'wechat' | 'mock';
    paymentNo?: string;
    providerTradeNo?: string | null;
    rawBody: string;
    signatureVerified: boolean;
    result: 'applied' | 'duplicate' | 'rejected' | 'error';
    reason?: string;
    amountCents?: number;
  }): Promise<void> {
    await this.prisma.paymentCallbackLog.create({
      data: {
        source: entry.source,
        paymentNo: entry.paymentNo ?? null,
        providerTradeNo: entry.providerTradeNo ?? null,
        rawBody: entry.rawBody.slice(0, 8000),
        signatureVerified: entry.signatureVerified,
        result: entry.result,
        reason: entry.reason ?? null,
        amountCents: entry.amountCents ?? null,
      },
    });
  }
}

function parseJsonObject(rawBody: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(rawBody) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // fallthrough
  }
  throw new BadRequestException('回调报文不是合法 JSON');
}
