import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AfterSale, Order, OrderItem } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import { statusLabel } from '../order/order-state';
import { PAYMENT_PROVIDER, PaymentProvider } from '../payment/payment-provider';
import {
  adminAfterSaleListQuerySchema,
  afterSaleCreateSchema,
  afterSaleReviewSchema,
  parseAfterSaleBody,
} from './dto/after-sale.dto';

export interface AfterSaleItemView {
  orderItemId: string;
  skuId: string;
  productTitle: string;
  spec: string;
  unitPriceCents: number;
  quantity: number;
  amountCents: number;
}

type OrderWithItems = Order & { items: OrderItem[] };

const REFUNDABLE_ORDER_STATUSES = new Set(['paid', 'shipped', 'completed']);
/** 七天无理由：completed 起算 7×24 小时 */
const SEVEN_DAYS_MS = 7 * 24 * 3_600_000;

/**
 * 售后与退款（T3.8，需求 §4.3.4 七天无理由/部分退；安全验收 S1/S4 延伸）。
 *
 * - 金额按 order_items 单价快照 × 数量由服务端计算，客户端金额被 schema 丢弃（S1）；
 * - 部分退：按订单项累计可退数量（quantity - refundedQuantity）与订单累计退款金额双重上限；
 * - 状态流：applied → approved → refunded；拒绝 rejected；退款期间订单 `refunding`，
 *   部分退完成后回退 `fromStatus`，全额退后订单 `refunded`；
 * - 库存只在「退货退款（return_refund）」时按数量回滚；仅退款不动库存；
 * - 用户只能操作本人订单（他人 403 + denied 审计），后台审核写审计。
 */
@Injectable()
export class AfterSaleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async apply(
    userId: string,
    orderId: string,
    body: unknown,
    ctx: AuditContext,
  ): Promise<AfterSale> {
    const parsed = parseAfterSaleBody(afterSaleCreateSchema, body);
    const order = (await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    })) as OrderWithItems | null;
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    if (order.userId !== userId) {
      await this.deny('after_sale.apply', orderId, userId, ctx);
      throw new ForbiddenException('无权访问该订单');
    }
    if (!REFUNDABLE_ORDER_STATUSES.has(order.status)) {
      throw new ConflictException(`订单当前状态「${statusLabel(order.status)}」不可申请售后`);
    }
    if (order.status === 'completed' && order.completedAt) {
      if (Date.now() - order.completedAt.getTime() > SEVEN_DAYS_MS) {
        throw new ConflictException('已超过七天无理由期限，无法申请售后');
      }
    }

    const open = await this.prisma.afterSale.findFirst({
      where: { orderId, status: { in: ['applied', 'approved', 'refunding'] } },
      select: { id: true },
    });
    if (open) {
      throw new ConflictException('该订单已有进行中的售后申请');
    }

    const lines = this.buildLines(order, parsed.items);
    const amountCents = lines.reduce((sum, line) => sum + line.amountCents, 0);
    if (amountCents <= 0) {
      throw new BadRequestException('退款金额必须大于 0');
    }
    if (order.refundedAmountCents + amountCents > order.totalAmountCents) {
      throw new ConflictException('累计退款金额不能超过订单实付金额');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const advanced = await tx.order.updateMany({
        where: { id: orderId, status: order.status },
        data: { status: 'refunding' },
      });
      if (advanced.count === 0) {
        throw new ConflictException('订单状态已变化，请刷新后重试');
      }
      return tx.afterSale.create({
        data: {
          afterSaleNo: buildAfterSaleNo(),
          orderId,
          userId,
          type: parsed.type,
          status: 'applied',
          reason: parsed.reason.trim(),
          description: parsed.description?.trim() || null,
          amountCents,
          items: lines as unknown as Prisma.InputJsonValue,
          fromStatus: order.status,
        },
      });
    });

    await this.audit.record({
      actorId: userId,
      actorRole: null,
      action: 'after_sale.apply',
      resource: 'after_sale',
      resourceId: created.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      after: {
        orderId,
        afterSaleNo: created.afterSaleNo,
        type: created.type,
        amountCents: created.amountCents,
      },
    });
    return created;
  }

  async listForUser(
    userId: string,
    orderId: string,
    ctx: AuditContext,
  ): Promise<{ items: AfterSale[]; total: number }> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    if (order.userId !== userId) {
      await this.deny('after_sale.read', orderId, userId, ctx);
      throw new ForbiddenException('无权访问该订单');
    }
    const items = await this.prisma.afterSale.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
    return { items, total: items.length };
  }

  /** 后台售后列表（T3.12）：状态/类型筛选 + 分页，供运营审核入口使用 */
  async listForAdmin(query: unknown): Promise<{ items: AfterSale[]; total: number }> {
    const parsed = parseAfterSaleBody(adminAfterSaleListQuerySchema, query ?? {});
    const where: Prisma.AfterSaleWhereInput = {
      ...(parsed.status ? { status: parsed.status } : {}),
      ...(parsed.type ? { type: parsed.type } : {}),
      ...(parsed.orderId ? { orderId: parsed.orderId } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.afterSale.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: parsed.limit,
        skip: parsed.offset,
      }),
      this.prisma.afterSale.count({ where }),
    ]);
    return { items, total };
  }

  async review(
    afterSaleId: string,
    body: unknown,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<AfterSale> {
    const parsed = parseAfterSaleBody(afterSaleReviewSchema, body);
    const afterSale = await this.prisma.afterSale.findUnique({ where: { id: afterSaleId } });
    if (!afterSale) {
      throw new NotFoundException('售后单不存在');
    }

    if (parsed.action === 'reject') {
      return this.reject(afterSale, parsed.reason ?? '', ctx, actor);
    }
    return this.approve(afterSale, ctx, actor);
  }

  private async reject(
    afterSale: AfterSale,
    reason: string,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<AfterSale> {
    if (afterSale.status !== 'applied') {
      throw new ConflictException(`售后当前状态「${afterSale.status}」不可拒绝`);
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.afterSale.updateMany({
        where: { id: afterSale.id, status: 'applied' },
        data: {
          status: 'rejected',
          rejectReason: reason.trim(),
          reviewedAt: new Date(),
          reviewedBy: actor.userId,
        },
      });
      if (changed.count === 0) {
        throw new ConflictException('售后状态已变化，请刷新后重试');
      }
      await tx.order.updateMany({
        where: { id: afterSale.orderId, status: 'refunding' },
        data: { status: afterSale.fromStatus },
      });
      return tx.afterSale.findUniqueOrThrow({ where: { id: afterSale.id } });
    });

    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'after_sale.reject',
      resource: 'after_sale',
      resourceId: afterSale.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { status: afterSale.status },
      after: { status: 'rejected', rejectReason: reason.trim() },
    });
    return updated;
  }

  private async approve(
    afterSale: AfterSale,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<AfterSale> {
    if (afterSale.status !== 'applied' && afterSale.status !== 'approved') {
      throw new ConflictException(`售后当前状态「${afterSale.status}」不可审核通过`);
    }

    // 先落 approved（重试时保持幂等），再调退款通道
    await this.prisma.afterSale.updateMany({
      where: { id: afterSale.id, status: 'applied' },
      data: { status: 'approved', reviewedAt: new Date(), reviewedBy: actor.userId },
    });

    const payment = await this.prisma.payment.findFirst({
      where: { orderId: afterSale.orderId, status: 'succeeded' },
      orderBy: { paidAt: 'desc' },
    });
    if (!payment) {
      throw new ConflictException('订单无成功支付记录，无法退款');
    }

    let refundNo = '';
    try {
      const result = await this.provider.refund({
        paymentNo: payment.paymentNo,
        amountCents: afterSale.amountCents,
        reason: `售后 ${afterSale.afterSaleNo}`,
      });
      refundNo = result.refundNo;
    } catch (error) {
      await this.prisma.afterSale.update({
        where: { id: afterSale.id },
        data: {
          status: 'approved',
          failReason: error instanceof Error ? error.message.slice(0, 200) : '退款通道异常',
        },
      });
      throw error;
    }

    const items = afterSale.items as unknown as AfterSaleItemView[];
    const updated = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.afterSale.updateMany({
        where: { id: afterSale.id, status: { in: ['applied', 'approved'] } },
        data: {
          status: 'refunded',
          refundedAt: new Date(),
          failReason: null,
          reviewedAt: new Date(),
          reviewedBy: actor.userId,
        },
      });
      if (changed.count === 0) {
        throw new ConflictException('售后状态已变化，请刷新后重试');
      }

      const order = await tx.order.update({
        where: { id: afterSale.orderId },
        data: { refundedAmountCents: { increment: afterSale.amountCents } },
      });
      const fullyRefunded = order.refundedAmountCents >= order.totalAmountCents;
      await tx.order.update({
        where: { id: order.id },
        data: { status: fullyRefunded ? 'refunded' : afterSale.fromStatus },
      });

      for (const line of items) {
        await tx.orderItem.update({
          where: { id: line.orderItemId },
          data: { refundedQuantity: { increment: line.quantity } },
        });
        if (afterSale.type === 'return_refund') {
          await tx.productSku.updateMany({
            where: { id: line.skuId },
            data: { stock: { increment: line.quantity } },
          });
        }
      }
      return tx.afterSale.findUniqueOrThrow({ where: { id: afterSale.id } });
    });

    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'after_sale.refund',
      resource: 'after_sale',
      resourceId: afterSale.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { status: afterSale.status, amountCents: afterSale.amountCents },
      after: { status: 'refunded', refundNo, amountCents: afterSale.amountCents },
    });
    return updated;
  }

  /** 校验订单项与可退数量，并按单价快照计算金额（S1；重复 orderItemId 合并） */
  private buildLines(
    order: OrderWithItems,
    requested: { orderItemId: string; quantity: number }[],
  ): AfterSaleItemView[] {
    const byId = new Map(order.items.map((item) => [item.id, item]));
    const merged = new Map<string, number>();
    for (const request of requested) {
      if (!byId.has(request.orderItemId)) {
        throw new BadRequestException('订单项不存在');
      }
      merged.set(request.orderItemId, (merged.get(request.orderItemId) ?? 0) + request.quantity);
    }

    return [...merged.entries()].map(([orderItemId, quantity]) => {
      const item = byId.get(orderItemId);
      if (!item) {
        throw new BadRequestException('订单项不存在');
      }
      const remaining = item.quantity - item.refundedQuantity;
      if (quantity > remaining) {
        throw new BadRequestException(`「${item.productTitle}」最多可退 ${remaining} 件`);
      }
      return {
        orderItemId: item.id,
        skuId: item.skuId,
        productTitle: item.productTitle,
        spec: item.spec,
        unitPriceCents: item.unitPriceCents,
        quantity,
        amountCents: item.unitPriceCents * quantity,
      };
    });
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
      resource: 'after_sale',
      resourceId,
      result: 'denied',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
  }
}

/** 售后单号：AS + yyyyMMddHHmmss + 4 位随机（唯一索引兜底） */
function buildAfterSaleNo(now = new Date()): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  return `AS${stamp}${pad(Math.floor(Math.random() * 10_000), 4)}`;
}
