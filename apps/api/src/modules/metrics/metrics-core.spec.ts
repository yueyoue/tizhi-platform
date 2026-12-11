import { computeMetrics, FUNNEL_STEPS, GMV_STATUSES, type MetricsFacts } from './metrics-core';

const FROM = '2026-12-01T00:00:00.000Z';
const TO = '2026-12-08T00:00:00.000Z';

function sampleFacts(): MetricsFacts {
  return {
    orders: [
      { status: 'paid', totalAmountCents: 7800, refundedAmountCents: 0, hasPaidAt: true },
      { status: 'completed', totalAmountCents: 5000, refundedAmountCents: 1200, hasPaidAt: true },
      { status: 'refunded', totalAmountCents: 3900, refundedAmountCents: 3900, hasPaidAt: true },
      {
        status: 'pending_payment',
        totalAmountCents: 2000,
        refundedAmountCents: 0,
        hasPaidAt: false,
      },
      { status: 'cancelled', totalAmountCents: 1000, refundedAmountCents: 0, hasPaidAt: false },
    ],
    assessment: { inProgress: 3, submitted: 7 },
    sessionsWithReport: 5,
    funnel: { view: 20, order: 8, paid: 6 },
  };
}

describe('数据报表口径（T5.5）', () => {
  it('GMV 只计已成交订单实付金额，未成交订单不计入', () => {
    const result = computeMetrics(sampleFacts(), FROM, TO);
    // paid 7800 + completed (5000-1200=3800) + refunded 0；pending/cancelled 不计
    expect(result.gmvCents).toBe(11600);
    expect(GMV_STATUSES).not.toContain('pending_payment');
    expect(GMV_STATUSES).not.toContain('cancelled');
  });

  it('订单数与支付订单数来自不同事实', () => {
    const result = computeMetrics(sampleFacts(), FROM, TO);
    expect(result.orderCount).toBe(5);
    expect(result.paidOrderCount).toBe(3);
    expect(result.ordersByStatus.paid).toBe(1);
    expect(result.ordersByStatus.completed).toBe(1);
    expect(result.ordersByStatus.pending_payment).toBe(1);
  });

  it('评测完成率与报告完成率按分母计算并保留 4 位', () => {
    const result = computeMetrics(sampleFacts(), FROM, TO);
    expect(result.assessmentSessions).toBe(10);
    expect(result.submittedSessions).toBe(7);
    expect(result.assessmentCompletionRate).toBe(0.7);
    expect(result.reportCompletionRate).toBeCloseTo(0.7143, 4);
  });

  it('转化漏斗按浏览→下单→支付顺序给出相对首步转化率', () => {
    const result = computeMetrics(sampleFacts(), FROM, TO);
    expect(result.funnel.map((item) => item.step)).toEqual([...FUNNEL_STEPS]);
    expect(result.funnel[0]).toMatchObject({ count: 20, conversionRate: 1 });
    expect(result.funnel[1].conversionRate).toBe(0.4);
    expect(result.funnel[2].conversionRate).toBe(0.3);
  });

  it('空样本所有比率与金额为 0，区间原样回显', () => {
    const result = computeMetrics(
      {
        orders: [],
        assessment: { inProgress: 0, submitted: 0 },
        sessionsWithReport: 0,
        funnel: { view: 0, order: 0, paid: 0 },
      },
      FROM,
      TO,
    );
    expect(result.gmvCents).toBe(0);
    expect(result.assessmentCompletionRate).toBe(0);
    expect(result.reportCompletionRate).toBe(0);
    // 首步固定 1；分母为 0 的后续步骤记 0
    expect(result.funnel[0].conversionRate).toBe(1);
    expect(result.funnel.slice(1).every((item) => item.conversionRate === 0)).toBe(true);
    expect(result.from).toBe(FROM);
    expect(result.to).toBe(TO);
  });

  it('退款额超过订单额时单个订单 GMV 不为负', () => {
    const result = computeMetrics(
      {
        ...sampleFacts(),
        orders: [
          {
            status: 'refunding',
            totalAmountCents: 1000,
            refundedAmountCents: 1500,
            hasPaidAt: true,
          },
        ],
      },
      FROM,
      TO,
    );
    expect(result.gmvCents).toBe(0);
  });
});
