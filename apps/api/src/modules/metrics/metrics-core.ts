import type { OrderStatus } from '@prisma/client';

/**
 * 数据报表口径（T5.5，需求 §5.1 数据报表）。
 *
 * 全部口径只用「已完成交易/已提交评测」的事实数据聚合，纯函数便于 e2e 用固定样本校验：
 * - GMV：已支付及之后状态（paid/shipped/completed/refunding/refunded）订单的**实付金额**
 *   = 订单总额 − 累计退款额；cancelled / pending_payment 不计入（未成交）。
 * - 订单数：窗口内创建的订单总数；支付订单数：有 paidAt 的订单数。
 * - 评测完成率：submitted 会话数 / 会话总数（in_progress + submitted）。
 * - 报告完成率：报告快照数 / submitted 会话数（一个评测可有多版本快照，按会话去重）。
 * - 转化漏斗：浏览商品(view) → 下单(order) → 支付成功(paid)，逐级计数；
 *   只用 TrackingEvent 的匿名事件与订单事实，不绑定用户身份属性（§6.1）。
 *
 * 所有比率保留 4 位小数（分母为 0 时记 0），前端按百分比展示。
 * 时间窗口为闭区间 [from, to]：from 省略不限下界，to 省略不限上界；日期形式的 to 取当天末尾。
 */

/** 计入 GMV 的订单状态：已成交（含已退款但曾成交的订单，退款额从 GMV 中扣除） */
export const GMV_STATUSES: readonly OrderStatus[] = [
  'paid',
  'shipped',
  'completed',
  'refunding',
  'refunded',
];

/** 漏斗步骤（顺序即展示顺序） */
export const FUNNEL_STEPS = ['view', 'order', 'paid'] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

export interface OrderFact {
  status: OrderStatus;
  totalAmountCents: number;
  refundedAmountCents: number;
  hasPaidAt: boolean;
}

export interface MetricsFacts {
  orders: OrderFact[];
  assessment: { inProgress: number; submitted: number };
  /** 已提交评测会话中，至少生成过 1 份报告的会话数（去重） */
  sessionsWithReport: number;
  funnel: { view: number; order: number; paid: number };
}

export interface FunnelStepDto {
  step: FunnelStep;
  count: number;
  /** 相对第一步的转化率，第一步固定 1 */
  conversionRate: number;
}

export interface MetricsOverviewDto {
  /** 统计区间（闭区间，ISO 字符串） */
  from: string;
  to: string;
  /** GMV（分）：已成交订单实付金额合计 */
  gmvCents: number;
  /** 订单总数（窗口内创建） */
  orderCount: number;
  /** 支付订单数（有 paidAt） */
  paidOrderCount: number;
  /** 各状态订单数 */
  ordersByStatus: Record<OrderStatus, number>;
  /** 评测会话总数 */
  assessmentSessions: number;
  /** 已提交评测会话数 */
  submittedSessions: number;
  /** 评测完成率（0–1） */
  assessmentCompletionRate: number;
  /** 报告完成率（0–1） */
  reportCompletionRate: number;
  /** 转化漏斗：浏览 → 下单 → 支付 */
  funnel: FunnelStepDto[];
}

const ORDER_STATUSES: readonly OrderStatus[] = [
  'pending_payment',
  'paid',
  'shipped',
  'completed',
  'cancelled',
  'refunding',
  'refunded',
];

/** 比率保留 4 位小数；分母 0 记 0 */
function rate(numerator: number, denominator: number): number {
  if (denominator <= 0) {
    return 0;
  }
  return Math.round((numerator / denominator) * 10_000) / 10_000;
}

/** 纯函数：把聚合事实换算为报表 DTO。所有口径集中于此，便于样本校验。 */
export function computeMetrics(facts: MetricsFacts, from: string, to: string): MetricsOverviewDto {
  const ordersByStatus = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0])) as Record<
    OrderStatus,
    number
  >;
  let gmvCents = 0;
  let paidOrderCount = 0;

  for (const order of facts.orders) {
    ordersByStatus[order.status] += 1;
    if (GMV_STATUSES.includes(order.status)) {
      const paid = Math.max(0, order.totalAmountCents - order.refundedAmountCents);
      gmvCents += paid;
    }
    if (order.hasPaidAt) {
      paidOrderCount += 1;
    }
  }

  const assessmentSessions = facts.assessment.inProgress + facts.assessment.submitted;
  const base = facts.funnel.view;
  const funnel = FUNNEL_STEPS.map<FunnelStepDto>((step) => ({
    step,
    count: facts.funnel[step],
    conversionRate: step === 'view' ? 1 : rate(facts.funnel[step], base),
  }));

  return {
    from,
    to,
    gmvCents,
    orderCount: facts.orders.length,
    paidOrderCount,
    ordersByStatus,
    assessmentSessions,
    submittedSessions: facts.assessment.submitted,
    assessmentCompletionRate: rate(facts.assessment.submitted, assessmentSessions),
    reportCompletionRate: rate(facts.sessionsWithReport, facts.assessment.submitted),
    funnel,
  };
}
