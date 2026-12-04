import { Button, Input, Modal, Popconfirm, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useState } from 'react';

import {
  AFTER_SALE_STATUS_LABELS,
  AFTER_SALE_TYPE_LABELS,
  formatCents,
  reviewAfterSale,
} from '../../api/order';
import type { AfterSale } from '../../api/order';

const STATUS_COLORS: Record<string, string> = {
  applied: 'orange',
  approved: 'blue',
  refunding: 'processing',
  refunded: 'green',
  rejected: 'default',
};

/**
 * 售后审核表格（T3.12）：运营/客服在 order:write 权限下审核。
 * 通过触发退款、拒绝需填原因；操作后由父组件刷新，不本地推断状态或金额。
 */
export function AfterSaleTable({
  items,
  onChanged,
  showOrder = false,
}: {
  items: AfterSale[];
  onChanged: () => void;
  showOrder?: boolean;
}) {
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const act = (id: string, action: 'approve' | 'reject', rejectReason?: string) => {
    reviewAfterSale(id, action, rejectReason)
      .then(() => {
        message.success(action === 'approve' ? '已通过并退款' : '已拒绝售后');
        setRejectingId(null);
        setReason('');
        onChanged();
      })
      .catch((error: Error) => message.error(error.message));
  };

  const columns: ColumnsType<AfterSale> = [
    ...(showOrder
      ? [
          {
            title: '订单',
            dataIndex: 'orderId',
            width: 160,
            render: (value: string) => <Typography.Text code>{value.slice(0, 12)}</Typography.Text>,
          },
        ]
      : []),
    {
      title: '售后单号',
      dataIndex: 'afterSaleNo',
      width: 180,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 100,
      render: (value: string) => AFTER_SALE_TYPE_LABELS[value] ?? value,
    },
    {
      title: '金额',
      dataIndex: 'amountCents',
      width: 110,
      render: (value: number) => formatCents(value),
    },
    {
      title: '原因',
      dataIndex: 'reason',
      render: (value: string, row: AfterSale) => (
        <>
          <div>{value}</div>
          {row.rejectReason && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              拒绝原因：{row.rejectReason}
            </Typography.Text>
          )}
        </>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: string) => (
        <Tag color={STATUS_COLORS[value] ?? 'default'}>
          {AFTER_SALE_STATUS_LABELS[value] ?? value}
        </Tag>
      ),
    },
    {
      title: '申请时间',
      dataIndex: 'appliedAt',
      width: 170,
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: '操作',
      width: 140,
      render: (_: unknown, row: AfterSale) =>
        row.status === 'applied' ? (
          <Space size={4}>
            <Popconfirm
              title="通过售后并退款？"
              description="将调用退款通道，金额按订单快照计算。"
              onConfirm={() => act(row.id, 'approve')}
            >
              <Button size="small" type="primary">
                通过
              </Button>
            </Popconfirm>
            <Button size="small" danger onClick={() => setRejectingId(row.id)}>
              拒绝
            </Button>
          </Space>
        ) : (
          <Typography.Text type="secondary">已处理</Typography.Text>
        ),
    },
  ];

  return (
    <>
      <Table
        rowKey="id"
        size="small"
        columns={columns}
        dataSource={items}
        pagination={false}
        locale={{ emptyText: '暂无售后单' }}
      />
      <Modal
        title="拒绝售后"
        open={rejectingId !== null}
        okText="确认拒绝"
        cancelText="取消"
        okButtonProps={{ disabled: reason.trim().length === 0 }}
        onOk={() => rejectingId && act(rejectingId, 'reject', reason.trim())}
        onCancel={() => {
          setRejectingId(null);
          setReason('');
        }}
      >
        <Typography.Paragraph type="secondary">
          拒绝后订单回退到申请前状态，退款金额不变。
        </Typography.Paragraph>
        <Input.TextArea
          rows={3}
          value={reason}
          maxLength={200}
          onChange={(event) => setReason(event.target.value)}
          placeholder="请填写拒绝原因（必填）"
        />
      </Modal>
    </>
  );
}
