import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Settlement, SupplyOrder, SupplyProduct, Supplier } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import {
  parseSupplyBody,
  settlementCreateSchema,
  supplyOrderCreateSchema,
  supplyOrderShipSchema,
  supplyProductCreateSchema,
  supplyProductReviewSchema,
} from './dto/supply.dto';

export interface Page<T> {
  items: T[];
  total: number;
}

function clamp(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(Math.trunc(parsed), min), max);
}

/**
 * 供货商域（T3.13，需求 §5.2）。
 *
 * - 供货商只供货：无店铺、无客户、无渠道，self 数据域严格按 Supplier.userId 过滤（S7）；
 * - 所有对外 DTO 不含消费者 id / 手机号 / 收货地址，供货单只描述平台采购；
 * - 供货价由供货商报、前台售价由平台定；采购与结算金额只由服务端按快照计算（S1）。
 */
@Injectable()
export class SupplyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ---------- 供货商 self 域 ----------

  async profile(userId: string, ctx: AuditContext, role: string | null): Promise<Supplier> {
    return this.self(userId, ctx, role);
  }

  async createProduct(
    userId: string,
    body: unknown,
    ctx: AuditContext,
    role: string | null,
  ): Promise<SupplyProduct> {
    const supplier = await this.self(userId, ctx, role);
    const input = parseSupplyBody(supplyProductCreateSchema, body);
    const product = await this.prisma.product.findUnique({ where: { id: input.productId } });
    if (!product) {
      throw new NotFoundException('平台商品不存在');
    }
    try {
      const created = await this.prisma.supplyProduct.create({
        data: {
          supplierId: supplier.id,
          productId: product.id,
          supplyPriceCents: input.supplyPriceCents,
          availableStock: input.availableStock,
          qualificationKeys: input.qualificationKeys,
          status: 'submitted',
        },
      });
      await this.audit.record({
        actorId: userId,
        actorRole: role,
        action: 'supply_product.create',
        resource: 'supply',
        resourceId: created.id,
        result: 'success',
        method: ctx.method,
        path: ctx.path,
        ip: ctx.ip,
        userAgent: ctx.userAgent,
      });
      return created;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('该商品已提交过供货资料');
      }
      throw error;
    }
  }

  async listProducts(
    userId: string,
    query: unknown,
    ctx: AuditContext,
    role: string | null,
  ): Promise<Page<SupplyProduct>> {
    const supplier = await this.self(userId, ctx, role);
    const page = query as { limit?: string; offset?: string };
    const take = clamp(page?.limit, 50, 1, 100);
    const skip = clamp(page?.offset, 0, 0, 100_000);
    const where = { supplierId: supplier.id };
    const [items, total] = await Promise.all([
      this.prisma.supplyProduct.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.supplyProduct.count({ where }),
    ]);
    return { items, total };
  }

  async getProduct(
    userId: string,
    id: string,
    ctx: AuditContext,
    role: string | null,
  ): Promise<SupplyProduct> {
    const supplier = await this.self(userId, ctx, role);
    const product = await this.prisma.supplyProduct.findUnique({ where: { id } });
    if (!product || product.supplierId !== supplier.id) {
      await this.deny('supply_product.read', userId, role, ctx, id);
      throw new ForbiddenException('无权访问该供货商品');
    }
    return product;
  }

  async listOrders(
    userId: string,
    query: unknown,
    ctx: AuditContext,
    role: string | null,
  ): Promise<Page<SupplyOrder>> {
    const supplier = await this.self(userId, ctx, role);
    const page = query as { limit?: string; offset?: string };
    const take = clamp(page?.limit, 50, 1, 100);
    const skip = clamp(page?.offset, 0, 0, 100_000);
    const where = { supplierId: supplier.id };
    const [items, total] = await Promise.all([
      this.prisma.supplyOrder.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
      this.prisma.supplyOrder.count({ where }),
    ]);
    return { items, total };
  }

  async getOrder(
    userId: string,
    id: string,
    ctx: AuditContext,
    role: string | null,
  ): Promise<SupplyOrder> {
    const supplier = await this.self(userId, ctx, role);
    const order = await this.prisma.supplyOrder.findUnique({ where: { id } });
    if (!order || order.supplierId !== supplier.id) {
      await this.deny('supply_order.read', userId, role, ctx, id);
      throw new ForbiddenException('无权访问该供货单');
    }
    return order;
  }

  async shipOrder(
    userId: string,
    id: string,
    body: unknown,
    ctx: AuditContext,
    role: string | null,
  ): Promise<SupplyOrder> {
    const supplier = await this.self(userId, ctx, role);
    const input = parseSupplyBody(supplyOrderShipSchema, body);
    const order = await this.prisma.supplyOrder.findUnique({ where: { id } });
    if (!order || order.supplierId !== supplier.id) {
      await this.deny('supply_order.ship', userId, role, ctx, id);
      throw new ForbiddenException('无权操作该供货单');
    }
    if (order.status !== 'created') {
      throw new ConflictException('该供货单当前状态不可发货');
    }
    const updated = await this.prisma.supplyOrder.update({
      where: { id: order.id },
      data: {
        status: 'shipped',
        carrier: input.carrier,
        trackingNo: input.trackingNo,
        shippedAt: new Date(),
      },
    });
    await this.audit.record({
      actorId: userId,
      actorRole: role,
      action: 'supply_order.ship',
      resource: 'supply',
      resourceId: order.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      after: { carrier: input.carrier, trackingNo: input.trackingNo },
    });
    return updated;
  }

  async listSettlements(
    userId: string,
    ctx: AuditContext,
    role: string | null,
  ): Promise<Page<Settlement>> {
    const supplier = await this.self(userId, ctx, role);
    const where = { supplierId: supplier.id };
    const [items, total] = await Promise.all([
      this.prisma.settlement.findMany({ where, orderBy: { createdAt: 'desc' } }),
      this.prisma.settlement.count({ where }),
    ]);
    return { items, total };
  }

  // ---------- 平台侧 ----------

  async adminListProducts(query: unknown): Promise<Page<SupplyProduct>> {
    const page = query as { status?: string; limit?: string; offset?: string };
    const take = clamp(page?.limit, 50, 1, 100);
    const skip = clamp(page?.offset, 0, 0, 100_000);
    const where: Prisma.SupplyProductWhereInput = page?.status
      ? { status: page.status as never }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.supplyProduct.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
      this.prisma.supplyProduct.count({ where }),
    ]);
    return { items, total };
  }

  async reviewProduct(
    id: string,
    body: unknown,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<SupplyProduct> {
    const input = parseSupplyBody(supplyProductReviewSchema, body);
    const product = await this.prisma.supplyProduct.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('供货商品不存在');
    if (product.status !== 'submitted') {
      throw new ConflictException('该供货商品已审核');
    }
    const updated = await this.prisma.supplyProduct.update({
      where: { id },
      data: {
        status: input.action === 'approve' ? 'approved' : 'rejected',
        rejectReason: input.action === 'reject' ? (input.reason ?? null) : null,
      },
    });
    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: `supply_product.${input.action}`,
      resource: 'supply',
      resourceId: id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { status: product.status },
      after: { status: updated.status },
    });
    return updated;
  }

  async adminCreateOrder(
    body: unknown,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<SupplyOrder> {
    const input = parseSupplyBody(supplyOrderCreateSchema, body);
    const supplyProduct = await this.prisma.supplyProduct.findUnique({
      where: { id: input.supplyProductId },
    });
    if (!supplyProduct) throw new NotFoundException('供货商品不存在');
    if (supplyProduct.status !== 'approved') {
      throw new ConflictException('供货商品未通过平台审核');
    }
    const product = await this.prisma.product.findUnique({
      where: { id: supplyProduct.productId },
    });
    if (!product) throw new NotFoundException('平台商品不存在');

    const amountCents = supplyProduct.supplyPriceCents * input.quantity;
    let order: SupplyOrder;
    try {
      order = await this.prisma.$transaction(async (tx) => {
        const changed = await tx.supplyProduct.updateMany({
          where: {
            id: supplyProduct.id,
            status: 'approved',
            availableStock: { gte: input.quantity },
          },
          data: { availableStock: { decrement: input.quantity } },
        });
        if (changed.count === 0) {
          throw new ConflictException('供货库存不足或商品状态已变化');
        }
        return tx.supplyOrder.create({
          data: {
            supplyOrderNo: buildNo('SO'),
            supplierId: supplyProduct.supplierId,
            supplyProductId: supplyProduct.id,
            productId: product.id,
            productTitle: product.title,
            quantity: input.quantity,
            supplyPriceCents: supplyProduct.supplyPriceCents,
            amountCents,
            status: 'created',
          },
        });
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('供货单号冲突，请重试');
      }
      throw error;
    }
    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'supply_order.create',
      resource: 'supply',
      resourceId: order.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      after: { supplierId: order.supplierId, amountCents, quantity: input.quantity },
    });
    return order;
  }

  async adminListOrders(query: unknown): Promise<Page<SupplyOrder>> {
    const page = query as { status?: string; limit?: string; offset?: string };
    const take = clamp(page?.limit, 50, 1, 100);
    const skip = clamp(page?.offset, 0, 0, 100_000);
    const where: Prisma.SupplyOrderWhereInput = page?.status
      ? { status: page.status as never }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.supplyOrder.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
      this.prisma.supplyOrder.count({ where }),
    ]);
    return { items, total };
  }

  async adminCompleteOrder(
    id: string,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<SupplyOrder> {
    const order = await this.prisma.supplyOrder.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('供货单不存在');
    if (order.status !== 'shipped') {
      throw new ConflictException('仅已发货供货单可完成');
    }
    const updated = await this.prisma.supplyOrder.update({
      where: { id },
      data: { status: 'completed', completedAt: new Date() },
    });
    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'supply_order.complete',
      resource: 'supply',
      resourceId: id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { status: order.status },
      after: { status: 'completed' },
    });
    return updated;
  }

  async adminCreateSettlement(
    body: unknown,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<Settlement> {
    const input = parseSupplyBody(settlementCreateSchema, body);
    const start = new Date(input.periodStart);
    const end = new Date(input.periodEnd);
    if (end <= start) {
      throw new BadRequestException('结算周期结束必须晚于开始');
    }
    const supplier = await this.prisma.supplier.findUnique({ where: { id: input.supplierId } });
    if (!supplier) throw new NotFoundException('供货商不存在');

    // 金额只由服务端按已完成供货单汇总，请求体 amountCents 被 schema 丢弃（S1）
    const aggregate = await this.prisma.supplyOrder.aggregate({
      where: {
        supplierId: supplier.id,
        status: 'completed',
        completedAt: { gte: start, lt: end },
      },
      _sum: { amountCents: true },
    });
    const amountCents = (aggregate._sum.amountCents ?? 0) - input.deductionCents;
    if (amountCents < 0) {
      throw new BadRequestException('扣减金额大于周期内采购金额');
    }
    try {
      const created = await this.prisma.settlement.create({
        data: {
          statementNo: buildNo('ST'),
          supplierId: supplier.id,
          periodStart: start,
          periodEnd: end,
          amountCents,
          deductionCents: input.deductionCents,
          invoiceNo: input.invoiceNo ?? null,
          status: 'confirmed',
        },
      });
      await this.audit.record({
        actorId: actor.userId,
        actorRole: actor.role,
        action: 'settlement.create',
        resource: 'finance',
        resourceId: created.id,
        result: 'success',
        method: ctx.method,
        path: ctx.path,
        ip: ctx.ip,
        userAgent: ctx.userAgent,
        after: { supplierId: supplier.id, amountCents, deductionCents: input.deductionCents },
      });
      return created;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('该供货商结算周期已存在结算单');
      }
      throw error;
    }
  }

  async adminListSettlements(query: unknown): Promise<Page<Settlement>> {
    const page = query as { supplierId?: string; limit?: string; offset?: string };
    const take = clamp(page?.limit, 50, 1, 100);
    const skip = clamp(page?.offset, 0, 0, 100_000);
    const where: Prisma.SettlementWhereInput = page?.supplierId
      ? { supplierId: page.supplierId }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.settlement.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
      this.prisma.settlement.count({ where }),
    ]);
    return { items, total };
  }

  // ---------- 内部 ----------

  private async self(userId: string, ctx: AuditContext, role: string | null): Promise<Supplier> {
    const supplier = await this.prisma.supplier.findUnique({ where: { userId } });
    if (!supplier || supplier.status !== 'active') {
      await this.deny('supply.scope', userId, role, ctx);
      throw new ForbiddenException('未绑定有效的供货商档案');
    }
    return supplier;
  }

  private async deny(
    action: string,
    userId: string,
    role: string | null,
    ctx: AuditContext,
    resourceId?: string,
  ): Promise<void> {
    await this.audit.record({
      actorId: userId,
      actorRole: role,
      action,
      resource: 'supply',
      resourceId: resourceId ?? null,
      result: 'denied',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
  }
}

/** 业务单号：前缀 + yyyyMMddHHmmss + 4 位随机 */
function buildNo(prefix: string, now = new Date()): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  return `${prefix}${stamp}${pad(Math.floor(Math.random() * 10_000), 4)}`;
}
