import { Injectable } from '@nestjs/common';
import type { OrderStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import {
  computeMetrics,
  type MetricsFacts,
  type MetricsOverviewDto,
  type OrderFact,
} from './metrics-core';
import type { MetricsQueryInput } from './dto/metrics.dto';

/** 把可选日期串归一为 Date；左闭右开窗口，'2026-12-01' 视为当天 00:00:00Z */
function parseBoundary(value: string | undefined, endOfDay = false): Date | undefined {
  if (!value) {
    return undefined;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(endOfDay ? `${value}T23:59:59.999Z` : `${value}T00:00:00.000Z`);
  }
  return new Date(value);
}

/**
 * 数据报表聚合（T5.5）。
 *
 * 口径全在 metrics-core.computeMetrics，本服务只负责从 Prisma 取事实数据：
 * - 订单按创建时间落在窗口内取快照金额/退款额/状态/paidAt；
 * - 评测会话按创建时间取状态计数；报告按已提交会话去重（ReportSnapshot 与会话无 Prisma 关联，
 *   先取窗口内 submitted 会话 id 再按 assessmentSessionId 回填）；
 * - 漏斗用 TrackingEvent：view/targetType=product 计浏览、order 事件与窗口内订单取较大者（埋点可能漏报，
 *   订单事实为准）、paid 取窗口内 paidAt 订单数。
 */
@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(query: MetricsQueryInput): Promise<MetricsOverviewDto> {
    const start = parseBoundary(query.from);
    const end = parseBoundary(query.to, true);

    const createdAt: Prisma.DateTimeFilter | undefined = {
      ...(start ? { gte: start } : {}),
      ...(end ? { lte: end } : {}),
    };
    const orderWhere: Prisma.OrderWhereInput = { createdAt };
    const sessionWhere: Prisma.AssessmentSessionWhereInput = { createdAt };

    const [orders, groupedSessions, submittedSessions, viewEvents, orderEvents, paidOrders] =
      await Promise.all([
        this.prisma.order.findMany({
          where: orderWhere,
          select: {
            status: true,
            totalAmountCents: true,
            refundedAmountCents: true,
            paidAt: true,
          },
        }),
        this.prisma.assessmentSession.groupBy({
          by: ['status'],
          where: sessionWhere,
          _count: { _all: true },
        }),
        this.prisma.assessmentSession.findMany({
          where: { ...sessionWhere, status: 'submitted' },
          select: { id: true },
        }),
        this.prisma.trackingEvent.count({
          where: {
            createdAt,
            eventType: 'view',
            targetType: 'product',
          },
        }),
        this.prisma.trackingEvent.count({
          where: {
            createdAt,
            eventType: 'order',
            targetType: 'product',
          },
        }),
        this.prisma.order.count({
          where: { ...orderWhere, paidAt: { not: null } },
        }),
      ]);

    const submitted = groupedSessions.find((row) => row.status === 'submitted')?._count._all ?? 0;
    const inProgress =
      groupedSessions.find((row) => row.status === 'in_progress')?._count._all ?? 0;

    // 报告完成率：窗口内 submitted 会话中至少生成一份报告的会话数（按会话去重）。
    const submittedIds = submittedSessions.map((session) => session.id);
    const reportRows = submittedIds.length
      ? await this.prisma.reportSnapshot.findMany({
          where: {
            assessmentSessionId: { in: submittedIds },
          },
          select: { assessmentSessionId: true },
          distinct: ['assessmentSessionId'],
        })
      : [];
    const sessionsWithReport = reportRows.length;

    const orderFacts: OrderFact[] = orders.map((order) => ({
      status: order.status as OrderStatus,
      totalAmountCents: order.totalAmountCents,
      refundedAmountCents: order.refundedAmountCents,
      hasPaidAt: order.paidAt !== null,
    }));

    const facts: MetricsFacts = {
      orders: orderFacts,
      assessment: { inProgress, submitted },
      sessionsWithReport,
      // 下单数取事件埋点与订单事实的较大者：埋点可能漏报，订单不会。
      funnel: {
        view: viewEvents,
        order: Math.max(orderEvents, orders.length),
        paid: paidOrders,
      },
    };

    const from = start?.toISOString() ?? '';
    const to = end?.toISOString() ?? '';
    return computeMetrics(facts, from, to);
  }
}
