import { Alert, Card, Col, DatePicker, Row, Space, Statistic, Typography } from 'antd';
import { useEffect, useState } from 'react';

import { fetchMetricsOverview, type MetricsOverview } from '../api/metrics';

const { RangePicker } = DatePicker;

const FUNNEL_LABELS: Record<string, string> = {
  view: '浏览商品',
  order: '下单',
  paid: '支付成功',
};

const STATUS_LABELS: Record<string, string> = {
  pending_payment: '待支付',
  paid: '已支付',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
  refunding: '退款中',
  refunded: '已退款',
};

/** 金额（分）格式化为元，避免浮点误差 */
function yuan(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** 比率（0–1）格式化为百分比 */
function percent(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

/** DatePicker 的值只需要 format 方法，避免直接依赖 dayjs（未在本包声明） */
interface DateLike {
  format: (pattern: string) => string;
}

/**
 * 数据报表（T5.5，需求 §5.1）：GMV / 订单 / 评测完成率 / 报告完成率 / 转化漏斗。
 *
 * 口径完全由服务端 metrics-core 计算（前端只展示）；权限 system:read，非管理员 403。
 * 默认近 30 天，可用日期区间筛选；to 为闭区间当天末尾（服务端口径）。
 */
export function MetricsPage() {
  const [data, setData] = useState<MetricsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [range, setRange] = useState<[DateLike, DateLike] | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 29 * 86_400_000);
    const fmt = (value: Date) => value.toISOString().slice(0, 10);
    const query = range
      ? { from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD') }
      : { from: fmt(thirtyDaysAgo), to: fmt(today) };
    fetchMetricsOverview(query)
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
    // range 为 null 时用默认近 30 天；区间变化触发刷新
  }, [range]);

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Row align="middle" justify="space-between">
        <Col>
          <Typography.Title level={4} style={{ marginBottom: 0 }}>
            数据报表
          </Typography.Title>
          <Typography.Text type="secondary">
            口径：GMV = 已成交订单实付金额（扣退款）；完成率分母为已创建会话/已提交会话
          </Typography.Text>
        </Col>
        <Col>
          <RangePicker
            onChange={(value) =>
              setRange(value ? (value as unknown as [DateLike, DateLike]) : null)
            }
          />
        </Col>
      </Row>

      {error && <Alert type="error" showIcon message={`加载失败：${error}`} />}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic title="GMV（元）" value={data ? yuan(data.gmvCents) : '—'} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic title="订单总数" value={data?.orderCount ?? 0} suffix="单" />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic
              title="评测完成率"
              value={data ? percent(data.assessmentCompletionRate) : '—'}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic title="报告完成率" value={data ? percent(data.reportCompletionRate) : '—'} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="转化漏斗" loading={loading}>
            <Space direction="vertical" style={{ width: '100%' }}>
              {data?.funnel.map((step, index) => (
                <div key={step.step}>
                  <Typography.Text>
                    {index + 1}. {FUNNEL_LABELS[step.step] ?? step.step}：{step.count} · 相对浏览{' '}
                    {percent(step.conversionRate)}
                  </Typography.Text>
                </div>
              ))}
            </Space>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="订单状态分布" loading={loading}>
            <Space direction="vertical" style={{ width: '100%' }}>
              {data &&
                Object.entries(data.ordersByStatus)
                  .filter(([, count]) => count > 0)
                  .map(([status, count]) => (
                    <div key={status}>
                      <Typography.Text>
                        {STATUS_LABELS[status] ?? status}：{count} 单
                      </Typography.Text>
                    </div>
                  ))}
              {data && Object.values(data.ordersByStatus).every((count) => count === 0) && (
                <Typography.Text type="secondary">当前区间无订单</Typography.Text>
              )}
            </Space>
          </Card>
        </Col>
      </Row>

      <Typography.Text type="secondary">
        统计区间：{data ? `${data.from} ~ ${data.to}` : '—'}
      </Typography.Text>
    </Space>
  );
}
