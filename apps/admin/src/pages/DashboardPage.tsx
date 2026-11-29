import { Card, Col, Row, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';

import { CapabilitiesResponse, fetchCapabilities } from '../api/capabilities';

/** 工作台占位：展示端能力开关（验证请求层与契约打通） */
export function DashboardPage() {
  const [caps, setCaps] = useState<CapabilitiesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCapabilities()
      .then(setCaps)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <Typography.Title level={4}>工作台</Typography.Title>
      </Col>
      <Col span={12}>
        <Card title="端能力开关（x-client=web）">
          {error && <Typography.Text type="danger">加载失败：{error}</Typography.Text>}
          {caps &&
            Object.entries(caps.capabilities).map(([key, enabled]) => (
              <Tag key={key} color={enabled ? 'green' : 'default'}>
                {key}: {enabled ? '开' : '关'}
              </Tag>
            ))}
          {!caps && !error && <Typography.Text type="secondary">加载中…</Typography.Text>}
        </Card>
      </Col>
      <Col span={12}>
        <Card title="待接入模块">
          <Typography.Paragraph type="secondary">
            商品 / 订单 / 内容 / 评测管理 / 合规管理 / 数据报表将按 DEV_PROGRESS 任务逐项接入。
          </Typography.Paragraph>
        </Card>
      </Col>
    </Row>
  );
}
