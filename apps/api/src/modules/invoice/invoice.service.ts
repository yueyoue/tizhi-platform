import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Invoice, Order } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import { statusLabel } from '../order/order-state';
import { INVOICE_PROVIDER, InvoiceProvider } from './invoice-provider';
import { parseInvoiceBody } from './dto/invoice.dto';

const INVOICABLE_ORDER_STATUSES = new Set(['paid', 'shipped', 'completed']);

type ApplyInput = ReturnType<typeof parseInvoiceBody>;

/** 幂等键：抬头/税号/邮箱/手机任一变化时不能静默复用旧票 */
function fingerprint(input: ApplyInput, amountCents: number): string {
  return JSON.stringify({
    titleType: input.titleType,
    title: input.title,
    taxNo: input.taxNo ?? null,
    email: input.email,
    phone: input.phone ?? null,
    amountCents,
  });
}

/**
 * 电子发票（T3.9，需求 §4.3.4 平台开具电子发票）。
 *
 * - 一单一票：`order_id` 唯一键保证重复申请幂等，同参数返回原票，不同参数 409；
 * - 金额取订单实付减累计退款，客户端金额字段被 schema 丢弃（S1）；
 * - 开票走 InvoiceProvider 抽象（Mock 回执可预期，external 骨架待服务商联调）；
 * - 本人订单隔离（他人 403 + denied 审计），申请/开具写审计。
 */
@Injectable()
export class InvoiceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(INVOICE_PROVIDER) private readonly provider: InvoiceProvider,
  ) {}

  async apply(userId: string, orderId: string, body: unknown, ctx: AuditContext): Promise<Invoice> {
    const input = parseInvoiceBody(body);
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    if (order.userId !== userId) {
      await this.deny('invoice.apply', orderId, userId, ctx);
      throw new ForbiddenException('无权访问该订单');
    }
    if (!INVOICABLE_ORDER_STATUSES.has(order.status)) {
      throw new ConflictException(`订单当前状态「${statusLabel(order.status)}」不可申请发票`);
    }

    const amountCents = order.totalAmountCents - order.refundedAmountCents;
    if (amountCents <= 0) {
      throw new ConflictException('订单已全额退款，不可申请发票');
    }
    const key = fingerprint(input, amountCents);

    const existing = await this.prisma.invoice.findUnique({ where: { orderId } });
    if (existing) {
      const same = this.fingerprintOf(existing) === key;
      if (existing.status === 'failed') {
        // 失败票同参数重试沿用原单号（不新建行），不同参数按冲突处理
        if (!same) {
          throw new ConflictException('该订单已有发票申请，抬头或金额与本次申请不一致');
        }
        await this.prisma.invoice.update({
          where: { id: existing.id },
          data: { status: 'issuing', failReason: null },
        });
        return this.issue(existing, order, input, amountCents);
      }
      if (same) {
        return existing;
      }
      throw new ConflictException('该订单已申请发票，抬头或金额与本次申请不一致');
    }

    return this.createInvoice(userId, order, input, amountCents, key, ctx);
  }

  async getForUser(userId: string, orderId: string, ctx: AuditContext): Promise<Invoice> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    if (order.userId !== userId) {
      await this.deny('invoice.read', orderId, userId, ctx);
      throw new ForbiddenException('无权访问该订单');
    }
    const invoice = await this.prisma.invoice.findUnique({ where: { orderId } });
    if (!invoice) {
      throw new NotFoundException('该订单尚未申请发票');
    }
    return invoice;
  }

  private fingerprintOf(invoice: Invoice): string {
    return fingerprint(
      {
        titleType: invoice.titleType,
        title: invoice.title,
        taxNo: invoice.taxNo ?? undefined,
        email: invoice.email,
        phone: invoice.phone ?? undefined,
      },
      invoice.amountCents,
    );
  }

  private async createInvoice(
    userId: string,
    order: Order,
    input: ApplyInput,
    amountCents: number,
    key: string,
    ctx: AuditContext,
  ): Promise<Invoice> {
    const invoiceNo = buildInvoiceNo();
    let created: Invoice;
    try {
      created = await this.prisma.invoice.create({
        data: {
          invoiceNo,
          orderId: order.id,
          userId,
          titleType: input.titleType,
          title: input.title,
          taxNo: input.taxNo ?? null,
          email: input.email,
          phone: input.phone ?? null,
          amountCents,
          status: 'issuing',
          provider: this.provider.name,
        },
      });
    } catch (error) {
      // 并发两次申请：唯一键兜底，回查后同参数视为幂等
      if ((error as { code?: string }).code === 'P2002') {
        const raced = await this.prisma.invoice.findUnique({ where: { orderId: order.id } });
        if (raced && this.fingerprintOf(raced) === key) {
          return raced;
        }
        throw new ConflictException('该订单已有不同的发票申请');
      }
      throw error;
    }

    await this.audit.record({
      actorId: userId,
      actorRole: null,
      action: 'invoice.apply',
      resource: 'invoice',
      resourceId: created.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      after: { orderId: order.id, invoiceNo, amountCents, titleType: input.titleType },
    });

    return this.issue(created, order, input, amountCents);
  }

  /** 调开票通道并落回执；失败落 failed 与原因，供同参数重试 */
  private async issue(
    invoice: Invoice,
    order: Order,
    input: ApplyInput,
    amountCents: number,
  ): Promise<Invoice> {
    try {
      const result = await this.provider.issue({
        invoiceNo: invoice.invoiceNo,
        orderNo: order.orderNo,
        amountCents,
        titleType: input.titleType,
        title: input.title,
        taxNo: input.taxNo ?? null,
        email: input.email,
        phone: input.phone ?? null,
      });
      return await this.prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          status: 'issued',
          providerInvoiceNo: result.providerInvoiceNo,
          downloadUrl: result.downloadUrl,
          issuedAt: new Date(),
          failReason: null,
        },
      });
    } catch (error) {
      await this.prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          status: 'failed',
          failReason: error instanceof Error ? error.message.slice(0, 200) : '开票通道异常',
        },
      });
      throw error;
    }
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
      resource: 'invoice',
      resourceId,
      result: 'denied',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
  }
}

/** 发票申请单号：INV + yyyyMMddHHmmss + 4 位随机（唯一索引兜底） */
function buildInvoiceNo(now = new Date()): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  return `INV${stamp}${pad(Math.floor(Math.random() * 10_000), 4)}`;
}
