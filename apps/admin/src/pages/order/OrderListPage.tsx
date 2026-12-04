import { Button, Card, Input, Select, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { fetchAdminOrders, formatCents, ORDER_STATUS_LABELS } from '../../api/order';
import type { Order } from '../../api/order';

const PAGE_SIZE = 20;
const STATUS_COLORS: Record<string, string> = {
  pending_payment: 'orange',
  paid: 'blue',
  shipped: 'cyan',
  completed: 'green',
  cancelled: 'default',
  refunding: 'processing',
  refunded: 'red',
};

/** 后台订单列表（T3.12）：服务端分页/筛选，状态与操作严格对应，前端不推断状态 */
export function OrderListPage() {
  const [items, setItems] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [keywordInput, setKeywordInput] = useState('');
  const [statusInput, setStatusInput] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState<{ keyword?: string; status?: string }>({});
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setLoading(true);
    fetchAdminOrders({
      keyword: query.keyword,
      status: query.status,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    })
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
      })
      .catch((error: Error) => message.error(error.message))
      .finally(() => setLoading(false));
  }, [query, page, tick]);

  const columns: ColumnsType<Order> = [
    {
      title: '订单号',
      dataIndex: 'orderNo',
      width: 220,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
    {
      title: '收货人',
      dataIndex: 'receiverName',
      width: 120,
      render: (value: string, row: Order) => (
        <>
          <div>{value}</div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {row.receiverPhone}
          </Typography.Text>
        </>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: string) => (
        <Tag color={STATUS_COLORS[value] ?? 'default'}>{ORDER_STATUS_LABELS[value] ?? value}</Tag>
      ),
    },
    {
      title: '金额',
      dataIndex: 'totalAmountCents',
      width: 120,
      render: (value: number, row: Order) => (
        <>
          <div>{formatCents(value)}</div>
          {row.refundedAmountCents > 0 && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              已退 {formatCents(row.refundedAmountCents)}
            </Typography.Text>
          )}
        </>
      ),
    },
    {
      title: '商品',
      width: 180,
      render: (_: unknown, row: Order) => (
        <>
          <div>{row.items[0]?.productTitle ?? '—'}</div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {row.items.length} 项 · 共 {row.items.reduce((sum, item) => sum + item.quantity, 0)} 件
          </Typography.Text>
        </>
      ),
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      width: 170,
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: '操作',
      width: 90,
      render: (_: unknown, row: Order) => (
        <Link to={`/orders/${row.id}`}>
          <Button size="small" type="link">
            详情
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <Card
      title="订单管理"
      extra={
        <Space>
          <Input.Search
            allowClear
            placeholder="订单号 / 收货人 / 手机号"
            style={{ width: 260 }}
            value={keywordInput}
            onChange={(event) => setKeywordInput(event.target.value)}
            onSearch={() => {
              setPage(1);
              setQuery({ keyword: keywordInput.trim() || undefined, status: statusInput });
            }}
          />
          <Select
            allowClear
            placeholder="状态"
            style={{ width: 130 }}
            value={statusInput}
            onChange={(value) => {
              setStatusInput(value);
              setPage(1);
              setQuery({ keyword: keywordInput.trim() || undefined, status: value });
            }}
            options={Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <Button
            onClick={() => {
              setKeywordInput('');
              setStatusInput(undefined);
              setQuery({});
              setPage(1);
              setTick((value) => value + 1);
            }}
          >
            重置
          </Button>
        </Space>
      }
    >
      <Table
        rowKey="id"
        size="small"
        loading={loading}
        columns={columns}
        dataSource={items}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total,
          showTotal: (count) => `共 ${count} 单`,
          onChange: (next) => setPage(next),
        }}
        locale={{ emptyText: '暂无订单' }}
      />
    </Card>
  );
}
