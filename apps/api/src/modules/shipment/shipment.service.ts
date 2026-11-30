import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Shipment } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import { canTransition, statusLabel } from '../order/order-state';
import { LOGISTICS_PROVIDER, LogisticsProvider, LogisticsTracking } from './logistics-provider';
import { parseShipmentBody, shipmentCreateSchema } from './dto/shipment.dto';

export interface LogisticsView {
  shipment: Shipment;
  tracking: LogisticsTracking;
}

/**
 * 发货与物流（T3.7，需求 §4.3.1 发货；安全验收 S3/S4 延伸口径）。
 *
 * - 发货与订单状态推进在同一事务：`paid → shipped` 是状态机唯一合法入口（order-state.ts），
 *   条件更新失败即回滚，不会出现「有发货单但订单没变已发货」；
 * - 一单一条发货单（`order_id` 唯一），同一承运商下物流单号唯一，重复录入 409；
 * - 用户查物流按 owner 校验，他人订单先写 denied 审计再 403；
 * - 物流查询走 LogisticsProvider（当前 Mock），真实通道后续替换。
 */
@Injectable()
export class ShipmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(LOGISTICS_PROVIDER) private readonly provider: LogisticsProvider,
  ) {}

  async ship(
    orderId: string,
    body: unknown,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<Shipment> {
    const parsed = parseShipmentBody(shipmentCreateSchema, body);
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    if (!canTransition(order.status, 'shipped')) {
      throw new ConflictException(`订单当前状态「${statusLabel(order.status)}」不可发货`);
    }
    const existing = await this.prisma.shipment.findUnique({ where: { orderId } });
    if (existing) {
      throw new ConflictException('该订单已发货');
    }

    let created: Shipment;
    try {
      created = await this.prisma.$transaction(async (tx) => {
        const advanced = await tx.order.updateMany({
          where: { id: orderId, status: 'paid' },
          data: { status: 'shipped', shippedAt: new Date() },
        });
        if (advanced.count === 0) {
          throw new ConflictException('订单状态已变化，请刷新后重试');
        }
        return tx.shipment.create({
          data: {
            shipmentNo: buildShipmentNo(),
            orderId,
            carrier: parsed.carrier,
            carrierName: parsed.carrierName?.trim() || null,
            trackingNo: parsed.trackingNo,
            status: 'shipped',
          },
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('该物流单号已被其他订单使用');
      }
      throw error;
    }

    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'shipment.create',
      resource: 'shipment',
      resourceId: created.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { orderId, orderStatus: order.status },
      after: {
        orderStatus: 'shipped',
        shipmentNo: created.shipmentNo,
        carrier: created.carrier,
        trackingNo: created.trackingNo,
      },
    });
    return created;
  }

  async listByOrder(orderId: string): Promise<{ items: Shipment[]; total: number }> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    const items = await this.prisma.shipment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
    return { items, total: items.length };
  }

  async logisticsForUser(
    userId: string,
    orderId: string,
    ctx: AuditContext,
  ): Promise<LogisticsView> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    if (order.userId !== userId) {
      await this.deny('shipment.read', orderId, userId, ctx);
      throw new ForbiddenException('无权访问该订单');
    }
    const shipment = await this.prisma.shipment.findUnique({ where: { orderId } });
    if (!shipment) {
      throw new NotFoundException('订单尚未发货');
    }

    const tracking = await this.provider.track({
      carrier: shipment.carrier,
      trackingNo: shipment.trackingNo,
    });
    // 物流侧已签收：补齐发货单状态（订单完成仍由用户确认收货触发，不在这里自动完成）
    if (tracking.status === 'delivered' && !shipment.deliveredAt) {
      await this.prisma.shipment.updateMany({
        where: { id: shipment.id, deliveredAt: null },
        data: { status: 'delivered', deliveredAt: new Date() },
      });
      const latest = await this.prisma.shipment.findUnique({ where: { id: shipment.id } });
      return { shipment: latest ?? shipment, tracking };
    }
    return { shipment, tracking };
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
      resource: 'shipment',
      resourceId,
      result: 'denied',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
  }
}

/** 发货单号：SHP + yyyyMMddHHmmss + 4 位随机（唯一索引兜底） */
function buildShipmentNo(now = new Date()): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  return `SHP${stamp}${pad(Math.floor(Math.random() * 10_000), 4)}`;
}
