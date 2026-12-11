import { Alert, Button, Card, Col, Input, Row, Space, Statistic, Table, Typography } from 'antd';
import { useEffect, useState } from 'react';

import {
  fetchErrors,
  fetchRuntimeMetrics,
  type ErrorEvent,
  type MetricsSnapshot,
} from '../api/observability';

/** 比率（0–1）格式化为百分比 */
function percent(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

/**
 * 系统监控（T5.6）：运行时关键指标 + 错误上报端。
 * 权限 system:read（仅管理员）；5xx 由全局异常过滤器上报，4xx 只计入请求指标。
 * 每 30 秒自动刷新，可按 x-request-id 过滤单次人为抛错。
 */
export function ObservabilityPage() {
  const [metrics, setMetrics] = useState<MetricsSnapshot | null>(null);
  const [errors, setErrors] = useState<ErrorEvent[]>([]);
  const [requestId, setRequestId] = useState('');
  const [applied, setApplied] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () => {
      setLoading(true);
      setError(null);
      Promise.all([fetchRuntimeMetrics(), fetchErrors(applied ? { requestId: applied } : {})])
        .then(([snapshot, list]) => {
          if (!alive) return;
          setMetrics(snapshot);
          setErrors(list.items);
        })
        .catch((cause: Error) => {
          if (alive) setError(cause.message);
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    };
    load();
    const timer = window.setInterval(load, 30_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [applied, nonce]);

  const columns = [
    {
      title: '时间',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: '关联 ID',
      dataIndex: 'requestId',
      key: 'requestId',
      render: (value?: string) => value ?? '—',
    },
    {
      title: '请求',
      key: 'request',
      render: (_value: unknown, row: ErrorEvent) => `${row.method} ${row.path}`,
    },
    { title: '状态', dataIndex: 'statusCode', key: 'statusCode' },
    { title: '类型', dataIndex: 'errorType', key: 'errorType' },
    { title: '错误信息', dataIndex: 'message', key: 'message' },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Row align="middle" justify="space-between">
        <Col>
          <Typography.Title level={4} style={{ marginBottom: 0 }}>
            系统监控
          </Typography.Title>
          <Typography.Text type="secondary">
            结构化日志输出 stdout；5xx 写入错误上报端，可按 requestId 关联单次请求
          </Typography.Text>
        </Col>
        <Col>
          <Space>
            <Input.Search
              allowClear
              placeholder="按 requestId 过滤"
              value={requestId}
              onChange={(event) => setRequestId(event.target.value)}
              onSearch={setApplied}
              style={{ width: 240 }}
            />
            <Button loading={loading} onClick={() => setNonce((value) => value + 1)}>
              刷新
            </Button>
          </Space>
        </Col>
      </Row>

      {error && <Alert type="error" showIcon message={`加载失败：${error}`} />}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic title="请求总数" value={metrics?.total ?? 0} suffix="次" />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic
              title="5xx 错误数"
              value={metrics?.statusClasses.serverError ?? 0}
              suffix="次"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic title="错误率" value={metrics ? percent(metrics.errorRate) : '—'} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic title="P95 延迟" value={metrics?.p95LatencyMs ?? 0} suffix="ms" />
          </Card>
        </Col>
      </Row>

      <Card title="错误上报" loading={loading}>
        <Table<ErrorEvent>
          rowKey="id"
          size="small"
          columns={columns}
          dataSource={errors}
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: '暂无错误事件（4xx 不计入上报）' }}
        />
      </Card>

      <Typography.Text type="secondary">
        快照时间：{metrics ? new Date(metrics.generatedAt).toLocaleString() : '—'}· 状态分布：2xx{' '}
        {metrics?.statusClasses.success ?? 0} / 3xx {metrics?.statusClasses.redirect ?? 0} / 4xx{' '}
        {metrics?.statusClasses.clientError ?? 0} / 5xx {metrics?.statusClasses.serverError ?? 0}·
        平均延迟 {metrics?.avgLatencyMs ?? 0} ms
      </Typography.Text>
    </Space>
  );
}
