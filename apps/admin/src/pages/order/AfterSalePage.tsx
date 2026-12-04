import { Button, Card, Select, Space, message } from 'antd';
import { useEffect, useState } from 'react';

import {
  AFTER_SALE_STATUS_LABELS,
  AFTER_SALE_TYPE_LABELS,
  fetchAdminAfterSales,
} from '../../api/order';
import type { AfterSale } from '../../api/order';
import { AfterSaleTable } from './AfterSaleTable';

const PAGE_SIZE = 20;

/** 后台售后列表（T3.12）：状态/类型筛选，审核动作与订单状态同步由服务端保证 */
export function AfterSalePage() {
  const [items, setItems] = useState<AfterSale[]>([]);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [type, setType] = useState<string | undefined>(undefined);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    fetchAdminAfterSales({ status, type, limit: PAGE_SIZE, offset: 0 })
      .then((res) => setItems(res.items))
      .catch((error: Error) => message.error(error.message));
  }, [status, type, tick]);

  return (
    <Card
      title="售后处理"
      extra={
        <Space>
          <Select
            allowClear
            placeholder="售后状态"
            style={{ width: 140 }}
            value={status}
            onChange={setStatus}
            options={Object.entries(AFTER_SALE_STATUS_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <Select
            allowClear
            placeholder="售后类型"
            style={{ width: 140 }}
            value={type}
            onChange={setType}
            options={Object.entries(AFTER_SALE_TYPE_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <Button onClick={() => setTick((value) => value + 1)}>刷新</Button>
        </Space>
      }
    >
      <AfterSaleTable items={items} showOrder onChanged={() => setTick((value) => value + 1)} />
    </Card>
  );
}
