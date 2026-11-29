import {
  Alert,
  Button,
  Card,
  DatePicker,
  Drawer,
  Input,
  InputNumber,
  Space,
  Table,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';

import { fetchAdminReport, fetchAdminReports } from '../../api/assessment';
import type { AdminReport, AdminReportDetail, AdminReportQuery } from '../../api/assessment';

const PAGE_SIZE = 20;

/**
 * 报告快照检索（T2.12，§5.1 评测管理）。
 *
 * 权限口径：接口要 `health:read`（运营/客服有，系统管理员在矩阵里对健康数据无权）；
 * 列表不下发 HTML、手机号已服务端脱敏；明细里的 HTML 用 sandbox 空 iframe 渲染（无脚本）。
 */
export function ReportsPage() {
  const [items, setItems] = useState<AdminReport[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<AdminReportQuery>({});
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [detail, setDetail] = useState<AdminReportDetail | null>(null);

  const [userId, setUserId] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [range, setRange] = useState<[string?, string?]>([undefined, undefined]);
  const [limit, setLimit] = useState<number>(PAGE_SIZE);

  useEffect(() => {
    setLoading(true);
    fetchAdminReports({ ...query, limit, offset: (page - 1) * limit })
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [query, page, limit, tick]);

  const search = () => {
    setError(null);
    setPage(1);
    setQuery({
      userId: userId.trim() || undefined,
      sessionId: sessionId.trim() || undefined,
      from: range[0],
      to: range[1],
    });
    setTick((value) => value + 1);
  };

  const reset = () => {
    setUserId('');
    setSessionId('');
    setRange([undefined, undefined]);
    setLimit(PAGE_SIZE);
    setQuery({});
    setPage(1);
    setTick((value) => value + 1);
  };

  const openDetail = (id: string) => {
    fetchAdminReport(id)
      .then(setDetail)
      .catch((e: Error) => setError(e.message));
  };

  const columns: ColumnsType<AdminReport> = [
    {
      title: '生成时间',
      dataIndex: 'generatedAt',
      width: 200,
      render: (value: string) => new Date(value).toLocaleString(),
    },
    { title: '用户', dataIndex: 'userId', width: 150 },
    {
      title: '手机号',
      dataIndex: 'userPhoneMasked',
      width: 130,
      render: (value: string | null) => value ?? '—',
    },
    { title: '会话', dataIndex: 'assessmentSessionId', width: 180 },
    {
      title: '版本（量表/模板）',
      width: 160,
      render: (_: unknown, row: AdminReport) => `${row.scaleVersion} / ${row.templateVersion}`,
    },
    {
      title: 'AI 版本',
      width: 140,
      render: (_: unknown, row: AdminReport) => row.aiModelVersion ?? '—',
    },
    {
      title: '操作',
      width: 100,
      render: (_: unknown, row: AdminReport) => (
        <Button size="small" onClick={() => openDetail(row.id)}>
          查看
        </Button>
      ),
    },
  ];

  return (
    <Card title="报告快照与作答明细">
      <Space wrap style={{ marginBottom: 12 }}>
        <Input
          allowClear
          placeholder="用户 ID"
          value={userId}
          onChange={(event) => setUserId(event.target.value)}
          style={{ width: 200 }}
        />
        <Input
          allowClear
          placeholder="会话 ID"
          value={sessionId}
          onChange={(event) => setSessionId(event.target.value)}
          style={{ width: 220 }}
        />
        <DatePicker.RangePicker
          onChange={(_, dateStrings) => {
            setRange([dateStrings[0] || undefined, dateStrings[1] || undefined]);
          }}
        />
        <InputNumber
          min={1}
          max={100}
          value={limit}
          onChange={(value) => setLimit(typeof value === 'number' ? value : PAGE_SIZE)}
        />
        <Button type="primary" onClick={search}>
          查询
        </Button>
        <Button onClick={reset}>重置</Button>
      </Space>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}

      <Table
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={items}
        columns={columns}
        pagination={{
          current: page,
          pageSize: limit,
          total,
          showSizeChanger: false,
          onChange: (nextPage) => setPage(nextPage),
        }}
      />

      <Drawer
        open={detail !== null}
        onClose={() => setDetail(null)}
        width={900}
        title={detail ? `快照 ${detail.id}` : '快照'}
      >
        {detail && (
          <>
            <Typography.Paragraph type="secondary">
              {`用户 ${detail.userId} · 手机号 ${detail.userPhoneMasked ?? '—'} · 量表 ${detail.scaleVersion} · 模板 ${detail.templateVersion}`}
            </Typography.Paragraph>
            <iframe
              title="报告快照"
              srcDoc={detail.html}
              sandbox=""
              style={{ width: '100%', height: '70vh', border: '1px solid #f0f0f0' }}
            />
          </>
        )}
      </Drawer>
    </Card>
  );
}
