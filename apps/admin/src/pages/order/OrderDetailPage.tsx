import {
  Button,
  Card,
  Descriptions,
  Input,
  Modal,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  fetchAdminAfterSales,
  fetchAdminOrder,
  fetchShipments,
  formatCents,
  ORDER_STATUS_LABELS,
  shipOrder,
  transitionOrder,
} from '../../api/order';
import type { AfterSale, Order, Shipment } from '../../api/order';
import { AfterSaleTable } from './AfterSaleTable';

/** 后台订单详情（T3.12）：条目快照、金额、收货快照、发货单与售后，操作全部走服务端接口 */
export function OrderDetailPage() {
  const { id = '' } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [afterSales, setAfterSales] = useState<AfterSale[]>([]);
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);
  const [shipOpen, setShipOpen] = useState(false);
  const [carrier, setCarrier] = useState('SF');
  const [carrierName, setCarrierName] = useState('顺丰速运');
  const [trackingNo, setTrackingNo] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchAdminOrder(id),
      fetchShipments(id),
      fetchAdminAfterSales({ orderId: id, limit: 50, offset: 0 }),
    ])
      .then(([detail, shipList, saleList]) => {
        setOrder(detail);
        setShipments(shipList.items);
        setAfterSales(saleList.items);
      })
      .catch((error: Error) => message.error(error.message))
      .finally(() => setLoading(false));
  }, [id, tick]);

  const doShip = () => {
    shipOrder(id, { carrier, carrierName, trackingNo })
      .then(() => {
        message.success('已发货，订单状态同步为已发货');
        setShipOpen(false);
        setTrackingNo('');
        setTick((value) => value + 1);
      })
      .catch((error: Error) => message.error(error.message));
  };

  const confirmReceipt = () => {
    transitionOrder(id, 'completed')
      .then(() => {
        message.success('订单已完成');
        setTick((value) => value + 1);
      })
      .catch((error: Error) => message.error(error.message));
  };

  const shipmentColumns: ColumnsType<Shipment> = [
    { title: '发货单号', dataIndex: 'shipmentNo', width: 200 },
    {
      title: '承运商',
      dataIndex: 'carrierName',
      render: (value: string | null, row: Shipment) => value ?? row.carrier,
    },
    { title: '物流单号', dataIndex: 'trackingNo', width: 180 },
    { title: '状态', dataIndex: 'status', width: 100 },
    {
      title: '发货时间',
      dataIndex: 'shippedAt',
      width: 170,
      render: (value: string) => new Date(value).toLocaleString(),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        title="订单详情"
        loading={loading && !order}
        extra={
          <Space>
            <Link to="/orders">
              <Button>返回列表</Button>
            </Link>
            {order?.status === 'paid' && (
              <Button type="primary" onClick={() => setShipOpen(true)}>
                发货
              </Button>
            )}
            {order?.status === 'shipped' && (
              <Button type="primary" onClick={confirmReceipt}>
                确认收货
              </Button>
            )}
          </Space>
        }
      >
        {order && (
          <>
            <Descriptions size="small" column={2} bordered>
              <Descriptions.Item label="订单号">{order.orderNo}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag>{ORDER_STATUS_LABELS[order.status] ?? order.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="收货人">{order.receiverName}</Descriptions.Item>
              <Descriptions.Item label="手机号">{order.receiverPhone}</Descriptions.Item>
              <Descriptions.Item label="收货地址" span={2}>
                {order.receiverAddress}
              </Descriptions.Item>
              <Descriptions.Item label="订单金额">
                {formatCents(order.totalAmountCents)}
              </Descriptions.Item>
              <Descriptions.Item label="累计退款">
                {formatCents(order.refundedAmountCents)}
              </Descriptions.Item>
              <Descriptions.Item label="下单时间">
                {new Date(order.createdAt).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="备注">{order.remark ?? '—'}</Descriptions.Item>
            </Descriptions>
            <Typography.Title level={5} style={{ marginTop: 16 }}>
              商品明细
            </Typography.Title>
            <Table
              rowKey="id"
              size="small"
              pagination={false}
              dataSource={order.items}
              columns={[
                { title: '商品', dataIndex: 'productTitle' },
                { title: '规格', dataIndex: 'spec' },
                {
                  title: '单价',
                  dataIndex: 'unitPriceCents',
                  render: (v: number) => formatCents(v),
                },
                { title: '数量', dataIndex: 'quantity' },
                {
                  title: '小计',
                  dataIndex: 'subtotalCents',
                  render: (v: number) => formatCents(v),
                },
                { title: '已退数量', dataIndex: 'refundedQuantity' },
              ]}
            />
          </>
        )}
      </Card>

      <Card title="发货记录">
        <Table
          rowKey="id"
          size="small"
          pagination={false}
          columns={shipmentColumns}
          dataSource={shipments}
          locale={{ emptyText: '尚未发货' }}
        />
      </Card>

      <Card title="售后处理">
        <AfterSaleTable items={afterSales} onChanged={() => setTick((value) => value + 1)} />
      </Card>

      <Modal
        title="订单发货"
        open={shipOpen}
        okText="确认发货"
        cancelText="取消"
        onOk={doShip}
        onCancel={() => setShipOpen(false)}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Input
            addonBefore="承运商"
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
          />
          <Input
            addonBefore="承运商名称"
            value={carrierName}
            onChange={(e) => setCarrierName(e.target.value)}
          />
          <Input
            addonBefore="物流单号"
            value={trackingNo}
            onChange={(e) => setTrackingNo(e.target.value)}
            placeholder="仅字母/数字/中划线，至少 6 位"
          />
        </Space>
      </Modal>
    </Space>
  );
}
