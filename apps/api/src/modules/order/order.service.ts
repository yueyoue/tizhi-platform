import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import {
  adminOrderListQuerySchema,
  orderCreateSchema,
  orderListQuerySchema,
  orderPreviewSchema,
  orderTransitionSchema,
  parseOrderBody,
} from './dto/order.dto';
import { OrderStatusValue, canTransition, statusLabel } from './order-state';

export type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export interface OrderLineView {
  skuId: string;
  productId: string;
  productTitle: string;
  spec: string;
  unitPriceCents: number;
  quantity: number;
  subtotalCents: number;
  imageKey: string | null;
}

export interface OrderPreviewView {
  seller: string;
  items: OrderLineView[];
  totalAmountCents: number;
}

/** 单商户自营：所有订单销售方恒为平台主体（需求 §4.3.1） */
const SELLER = '平台自营';

/**
 * 订单（T3.4，需求 §4.3.1；安全验收 S1/S3/S4）。
 *
 * - S1：金额只用服务端 SKU 价重算，请求体里的价格字段被 schema 丢弃；
 * - S3：状态机白名单单控（order-state.ts），非法跳转一律 409；幂等键 + 事务扣库存防重复下单；
 * - S4：订单按 owner 校验，越权读/写返回 403 且先写 denied 审计；
 * - 订单项存商品标题/规格/单价快照，商品改价改标题不影响历史订单。
 */
@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async preview(userId: string, body: unknown): Promise<OrderPreviewView> {
    const parsed = parseOrderBody(orderPreviewSchema, body);
    const lines = await this.resolveLines(this.prisma, userId, parsed.items);
    return {
      seller: SELLER,
      items: lines,
      totalAmountCents: lines.reduce((sum, line) => sum + line.subtotalCents, 0),
    };
  }

  async create(userId: string, body: unknown, ctx: AuditContext): Promise<OrderWithItems> {
    const parsed = parseOrderBody(orderCreateSchema, body);
    try {
      const order = await this.prisma.$transaction(async (tx) => {
        if (parsed.idempotencyKey) {
          const existing = await tx.order.findUnique({
            where: {
              userId_idempotencyKey: { userId, idempotencyKey: parsed.idempotencyKey },
            },
            include: { items: true },
          });
          if (existing) {
            return existing;
          }
        }

        const lines = await this.resolveLines(tx, userId, parsed.items);
        for (const line of lines) {
          const updated = await tx.productSku.updateMany({
            where: { id: line.skuId, status: 'enabled', stock: { gte: line.quantity } },
            data: { stock: { decrement: line.quantity } },
          });
          if (updated.count === 0) {
            throw new ConflictException(
              `「${line.productTitle} ${line.spec}」库存不足，请调整数量后重试`,
            );
          }
        }

        const totalAmountCents = lines.reduce((sum, line) => sum + line.subtotalCents, 0);
        const created = await tx.order.create({
          data: {
            orderNo: buildOrderNo(),
            userId,
            idempotencyKey: parsed.idempotencyKey ?? null,
            totalAmountCents,
            receiverName: parsed.receiverName.trim(),
            receiverPhone: parsed.receiverPhone,
            receiverAddress: parsed.receiverAddress.trim(),
            remark: parsed.remark?.trim() ?? null,
            items: {
              create: lines.map((line) => ({
                productId: line.productId,
                skuId: line.skuId,
                productTitle: line.productTitle,
                spec: line.spec,
                unitPriceCents: line.unitPriceCents,
                quantity: line.quantity,
                subtotalCents: line.subtotalCents,
                imageKey: line.imageKey,
              })),
            },
          },
          include: { items: true },
        });

        // 下单即从购物车移除对应条目（单商户无拆单）
        await tx.cartItem.deleteMany({
          where: { userId, skuId: { in: lines.map((line) => line.skuId) } },
        });
        return created;
      });

      await this.audit.record({
        actorId: userId,
        actorRole: null,
        action: 'order.create',
        resource: 'order',
        resourceId: order.id,
        result: 'success',
        method: ctx.method,
        path: ctx.path,
        ip: ctx.ip,
        userAgent: ctx.userAgent,
        after: { orderNo: order.orderNo, totalAmountCents: order.totalAmountCents },
      });
      return order;
    } catch (error) {
      // 并发下幂等键唯一冲突：另一请求已建单，取回该单返回（不重复扣库存）
      if (
        parsed.idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.order.findUnique({
          where: { userId_idempotencyKey: { userId, idempotencyKey: parsed.idempotencyKey } },
          include: { items: true },
        });
        if (existing) {
          return existing;
        }
      }
      throw error;
    }
  }

  async list(userId: string, query: unknown): Promise<{ items: OrderWithItems[]; total: number }> {
    const parsed = parseOrderBody(orderListQuerySchema, query ?? {});
    const where: Prisma.OrderWhereInput = {
      userId,
      ...(parsed.status ? { status: parsed.status } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: parsed.limit,
        skip: parsed.offset,
        include: { items: true },
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items, total };
  }

  async get(userId: string, id: string, ctx: AuditContext): Promise<OrderWithItems> {
    const order = await this.requireOrder(id);
    await this.assertOwner(order, userId, 'order.read', ctx);
    return order;
  }

  /** 后台订单列表（T3.12）：只按订单字段检索，不做 owner 过滤（由 RbacGuard 的 order:read 授权） */
  async adminList(query: unknown): Promise<{ items: OrderWithItems[]; total: number }> {
    const parsed = parseOrderBody(adminOrderListQuerySchema, query ?? {});
    const keyword = parsed.keyword?.trim();
    const where: Prisma.OrderWhereInput = {
      ...(parsed.status ? { status: parsed.status } : {}),
      ...(keyword
        ? {
            OR: [
              { orderNo: { contains: keyword, mode: 'insensitive' } },
              { receiverName: { contains: keyword, mode: 'insensitive' } },
              { receiverPhone: { contains: keyword } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: parsed.limit,
        skip: parsed.offset,
        include: { items: true },
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items, total };
  }

  async adminGet(id: string): Promise<OrderWithItems> {
    return this.requireOrder(id);
  }

  async cancel(userId: string, id: string, ctx: AuditContext): Promise<OrderWithItems> {
    const order = await this.requireOrder(id);
    await this.assertOwner(order, userId, 'order.cancel', ctx);
    if (order.status !== 'pending_payment') {
      throw new ConflictException(`当前状态「${statusLabel(order.status)}」不可取消`);
    }

    const cancelled = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id, status: 'pending_payment' },
        data: { status: 'cancelled', cancelledAt: new Date() },
      });
      if (updated.count === 0) {
        throw new ConflictException('订单状态已变化，请刷新后重试');
      }
      for (const item of order.items) {
        await tx.productSku.updateMany({
          where: { id: item.skuId },
          data: { stock: { increment: item.quantity } },
        });
      }
      return tx.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
    });

    await this.auditSuccess('order.cancel', order.id, userId, ctx, order.status, cancelled.status);
    return cancelled;
  }

  async confirmReceipt(userId: string, id: string, ctx: AuditContext): Promise<OrderWithItems> {
    const order = await this.requireOrder(id);
    await this.assertOwner(order, userId, 'order.confirm', ctx);
    if (order.status !== 'shipped') {
      throw new ConflictException(`当前状态「${statusLabel(order.status)}」不可确认收货`);
    }

    const completed = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id, status: 'shipped' },
        data: { status: 'completed', completedAt: new Date() },
      });
      if (updated.count === 0) {
        throw new ConflictException('订单状态已变化，请刷新后重试');
      }
      return tx.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
    });

    await this.auditSuccess('order.confirm', order.id, userId, ctx, order.status, completed.status);
    return completed;
  }

  /** 后台通用状态流转：支付回调（T3.5）、发货（T3.7）、后台操作（T3.12）共用同一白名单 */
  async adminTransition(
    orderId: string,
    body: unknown,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<OrderWithItems> {
    const parsed = parseOrderBody(orderTransitionSchema, body);
    const to = parsed.status as OrderStatusValue;
    const order = await this.requireOrder(orderId);
    if (!canTransition(order.status, to)) {
      throw new ConflictException(
        `不允许从「${statusLabel(order.status)}」流转到「${statusLabel(to)}」`,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const data: Prisma.OrderUpdateManyMutationInput = { status: to };
      if (to === 'paid') data.paidAt = new Date();
      if (to === 'shipped') data.shippedAt = new Date();
      if (to === 'completed') data.completedAt = new Date();
      if (to === 'cancelled') data.cancelledAt = new Date();

      const result = await tx.order.updateMany({
        where: { id: orderId, status: order.status },
        data,
      });
      if (result.count === 0) {
        throw new ConflictException('订单状态已变化，请刷新后重试');
      }
      if (to === 'cancelled') {
        for (const item of order.items) {
          await tx.productSku.updateMany({
            where: { id: item.skuId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    });

    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'order.status',
      resource: 'order',
      resourceId: orderId,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { status: order.status },
      after: { status: to },
    });
    return updated;
  }

  // ---------- 内部 ----------

  private async requireOrder(id: string): Promise<OrderWithItems> {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    return order;
  }

  private async assertOwner(
    order: OrderWithItems,
    userId: string,
    action: string,
    ctx: AuditContext,
  ): Promise<void> {
    if (order.userId === userId) {
      return;
    }
    await this.audit.record({
      actorId: userId,
      actorRole: null,
      action,
      resource: 'order',
      resourceId: order.id,
      result: 'denied',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
    throw new ForbiddenException('无权访问该订单');
  }

  private async auditSuccess(
    action: string,
    orderId: string,
    userId: string,
    ctx: AuditContext,
    before: string,
    after: string,
  ): Promise<void> {
    await this.audit.record({
      actorId: userId,
      actorRole: null,
      action,
      resource: 'order',
      resourceId: orderId,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { status: before },
      after: { status: after },
    });
  }

  /**
   * 把「下单明细」解析成可结算行：items 省略时取本人购物车。
   * 价格一律取 SKU 的 priceCents（S1），库存/上下架校验只读，真正扣减在事务内条件更新。
   */
  private async resolveLines(
    client: Prisma.TransactionClient,
    userId: string,
    items?: { skuId: string; quantity: number }[],
  ): Promise<OrderLineView[]> {
    let requests: { skuId: string; quantity: number }[];
    if (items && items.length > 0) {
      const merged = new Map<string, number>();
      for (const item of items) {
        merged.set(item.skuId, (merged.get(item.skuId) ?? 0) + item.quantity);
      }
      requests = [...merged.entries()].map(([skuId, quantity]) => ({ skuId, quantity }));
      if (requests.some((request) => request.quantity > 99)) {
        throw new BadRequestException('同一 SKU 数量不能超过 99');
      }
    } else {
      const cart = await client.cartItem.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      });
      if (cart.length === 0) {
        throw new BadRequestException('购物车为空，无法下单');
      }
      requests = cart.map((row) => ({ skuId: row.skuId, quantity: row.quantity }));
    }

    const skus = await client.productSku.findMany({
      where: { id: { in: requests.map((request) => request.skuId) } },
      include: { product: true },
    });
    const bySku = new Map(skus.map((sku) => [sku.id, sku]));

    return requests.map((request) => {
      const sku = bySku.get(request.skuId);
      if (!sku) {
        throw new ConflictException('商品已不存在，请刷新购物车后重试');
      }
      if (sku.product.status !== 'on_sale') {
        throw new ConflictException(`「${sku.product.title}」已下架，无法下单`);
      }
      if (sku.status !== 'enabled') {
        throw new ConflictException(`「${sku.product.title} ${sku.spec}」已停用，无法下单`);
      }
      if (sku.stock < request.quantity) {
        throw new ConflictException(
          `「${sku.product.title} ${sku.spec}」库存不足，仅剩 ${sku.stock} 件`,
        );
      }
      return {
        skuId: sku.id,
        productId: sku.productId,
        productTitle: sku.product.title,
        spec: sku.spec,
        unitPriceCents: sku.priceCents,
        quantity: request.quantity,
        subtotalCents: sku.priceCents * request.quantity,
        imageKey: sku.product.imageKeys[0] ?? null,
      };
    });
  }
}

/** 订单号：TZ + yyyyMMddHHmmss + 4 位随机（唯一索引兜底） */
function buildOrderNo(now = new Date()): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  return `TZ${stamp}${pad(Math.floor(Math.random() * 10_000), 4)}`;
}
