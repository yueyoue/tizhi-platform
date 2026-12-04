import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma, Review } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import { ComplianceService } from '../compliance/compliance.service';
import { statusLabel } from '../order/order-state';
import { parseCreateReviewBody, parseHideBody, parseReplyBody } from './dto/review.dto';

/** 已付款且已发货/已完成才允许评价；退款中/已退款/取消/待支付均不可评价 */
const REVIEWABLE_ORDER_STATUSES = new Set(['shipped', 'completed']);

export interface PagedReviews {
  items: Review[];
  total: number;
}

export interface ReviewQuery {
  limit?: string;
  offset?: string;
}

export interface AdminReviewQuery extends ReviewQuery {
  hidden?: string;
  productId?: string;
  userId?: string;
}

function numberFrom(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(Math.max(Math.trunc(parsed), min), max);
}

/**
 * 商品评价（T3.10，需求 §4.3.5）。
 *
 * - 购买校验：仅订单本人、已发货/已完成、且订单项确含该商品且未全退才可评价；
 * - 一单一商品一评，由 `@@unique([orderId, productId])` 兜底并发；
 * - 正文与商家回复都过 T2.8 合规引擎 `review_reply` 场景，命中即拒并落命中日志（S5）；
 * - 越权、隐藏、回复均写审计。
 */
@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly compliance: ComplianceService,
  ) {}

  async create(userId: string, body: unknown, ctx: AuditContext): Promise<Review> {
    const input = parseCreateReviewBody(body);
    const order = await this.prisma.order.findUnique({
      where: { id: input.orderId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('订单不存在');
    }
    if (order.userId !== userId) {
      await this.deny('review.apply', order.id, userId, ctx);
      throw new ForbiddenException('无权评价该订单');
    }
    if (!REVIEWABLE_ORDER_STATUSES.has(order.status)) {
      throw new ConflictException(`订单当前状态「${statusLabel(order.status)}」不可评价`);
    }
    const item = order.items.find(
      (row) => row.productId === input.productId && row.quantity > row.refundedQuantity,
    );
    if (!item) {
      throw new BadRequestException('该商品不在已购订单中或已全额退款');
    }

    const existing = await this.prisma.review.findUnique({
      where: { orderId_productId: { orderId: order.id, productId: input.productId } },
    });
    if (existing) {
      throw new ConflictException('该商品已评价，请勿重复提交');
    }

    await this.guardText(input.content, 'content', userId, order.id);

    const reviewNo = buildReviewNo();
    try {
      const created = await this.prisma.review.create({
        data: {
          reviewNo,
          orderId: order.id,
          userId,
          productId: input.productId,
          productTitle: item.productTitle,
          rating: input.rating,
          content: input.content,
        },
      });
      await this.audit.record({
        actorId: userId,
        actorRole: null,
        action: 'review.create',
        resource: 'review',
        resourceId: created.id,
        result: 'success',
        method: ctx.method,
        path: ctx.path,
        ip: ctx.ip,
        userAgent: ctx.userAgent,
        after: { orderId: order.id, productId: input.productId, rating: input.rating },
      });
      return created;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('该商品已评价，请勿重复提交');
      }
      throw error;
    }
  }

  async listForProduct(productId: string, query: ReviewQuery): Promise<PagedReviews> {
    const take = numberFrom(query.limit, 20, 1, 50);
    const skip = numberFrom(query.offset, 0, 0, 100_000);
    const where: Prisma.ReviewWhereInput = { productId, hidden: false };
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.review.count({ where }),
    ]);
    return { items, total };
  }

  async listForAdmin(query: AdminReviewQuery): Promise<PagedReviews> {
    const take = numberFrom(query.limit, 50, 1, 200);
    const skip = numberFrom(query.offset, 0, 0, 100_000);
    const where: Prisma.ReviewWhereInput = {
      ...(query.productId ? { productId: query.productId } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.hidden === 'true' || query.hidden === 'false'
        ? { hidden: query.hidden === 'true' }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
      this.prisma.review.count({ where }),
    ]);
    return { items, total };
  }

  async reply(
    reviewId: string,
    adminUserId: string,
    body: unknown,
    ctx: AuditContext,
    adminRole: string | null,
  ): Promise<Review> {
    const input = parseReplyBody(body);
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw new NotFoundException('评价不存在');
    }
    await this.guardText(input.reply, 'reply', adminUserId, review.id);
    const updated = await this.prisma.review.update({
      where: { id: review.id },
      data: { reply: input.reply, replyBy: adminUserId, replyAt: new Date() },
    });
    await this.audit.record({
      actorId: adminUserId,
      actorRole: adminRole,
      action: 'review.reply',
      resource: 'review',
      resourceId: review.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { reply: review.reply },
      after: { reply: input.reply },
    });
    return updated;
  }

  async setHidden(
    reviewId: string,
    adminUserId: string,
    body: unknown,
    ctx: AuditContext,
    adminRole: string | null,
  ): Promise<Review> {
    const input = parseHideBody(body);
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw new NotFoundException('评价不存在');
    }
    const updated = await this.prisma.review.update({
      where: { id: review.id },
      data: { hidden: input.hidden },
    });
    await this.audit.record({
      actorId: adminUserId,
      actorRole: adminRole,
      action: input.hidden ? 'review.hide' : 'review.show',
      resource: 'review',
      resourceId: review.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { hidden: review.hidden },
      after: { hidden: input.hidden },
    });
    return updated;
  }

  /** 正文与回复共用 review_reply 场景：体质定位/功效词与商品侧同规则，命中即拒 */
  private async guardText(
    text: string,
    field: 'content' | 'reply',
    actorId: string,
    subjectId?: string,
  ): Promise<void> {
    const check = await this.compliance.check({
      scene: 'review_reply',
      text,
      field,
      subjectType: 'review',
      subjectId,
      actorId,
      clientType: 'app',
    });
    if (check.verdict === 'block') {
      const terms = check.hits.map((hit) => hit.term).join('、');
      throw new BadRequestException(`文案命中禁用词（${terms}），请修改后再提交`);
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
      resource: 'review',
      resourceId,
      result: 'denied',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
  }
}

/** 评价编号：RV + yyyyMMddHHmmss + 4 位随机（唯一索引兜底） */
function buildReviewNo(now = new Date()): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  return `RV${stamp}${pad(Math.floor(Math.random() * 10_000), 4)}`;
}
