import {
  Alert,
  Button,
  Card,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { deleteProduct, fetchProducts } from '../../api/product';
import type { Product, ProductStatus } from '../../api/product';
import { formatCents } from './product-form';

const PAGE_SIZE = 20;

const STATUS_META: Record<ProductStatus, { label: string; color: string }> = {
  draft: { label: '草稿', color: 'default' },
  on_sale: { label: '在售', color: 'green' },
  off_shelf: { label: '已下架', color: 'orange' },
};

const STATUS_OPTIONS = (Object.keys(STATUS_META) as ProductStatus[]).map((value) => ({
  value,
  label: STATUS_META[value].label,
}));

function priceRange(product: Product): string {
  if (product.skus.length === 0) {
    return '—';
  }
  const prices = product.skus.map((sku) => sku.priceCents);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatCents(min) : `${formatCents(min)} ~ ${formatCents(max)}`;
}

/**
 * 商品列表（T3.1-B，需求 §4.3 平台自营）。
 *
 * 数据全部走 `/v1/admin/products`（product:read 可读、product:write 可写）；
 * 删除在售商品会被服务端拒绝（409），列表侧只做二次确认，不做状态绕过。
 */
export function ProductListPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keywordInput, setKeywordInput] = useState('');
  const [statusInput, setStatusInput] = useState<ProductStatus | undefined>(undefined);
  const [query, setQuery] = useState<{ keyword?: string; status?: ProductStatus }>({});
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchProducts({
      keyword: query.keyword,
      status: query.status,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    })
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [query, page, tick]);

  const search = () => {
    setPage(1);
    setQuery({ keyword: keywordInput.trim() || undefined, status: statusInput });
  };

  const reset = () => {
    setKeywordInput('');
    setStatusInput(undefined);
    setQuery({});
    setPage(1);
  };

  const remove = (product: Product) => {
    deleteProduct(product.id)
      .then(() => {
        message.success(`商品 ${product.code} 已删除`);
        setTick((value) => value + 1);
      })
      .catch((e: Error) => setError(e.message));
  };

  const columns: ColumnsType<Product> = [
    {
      title: '货号',
      dataIndex: 'code',
      width: 130,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
    {
      title: '商品',
      dataIndex: 'title',
      render: (value: string, row: Product) => (
        <>
          <div>{value}</div>
          {row.sellingPoint && (
            <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
              {row.sellingPoint}
            </Typography.Text>
          )}
        </>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: ProductStatus) => (
        <Tag color={STATUS_META[value].color}>{STATUS_META[value].label}</Tag>
      ),
    },
    {
      title: 'SKU / 价格区间',
      width: 180,
      render: (_: unknown, row: Product) => (
        <>
          <div>{`${row.skus.length} 个规格`}</div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {priceRange(row)}
          </Typography.Text>
        </>
      ),
    },
    {
      title: '图片',
      dataIndex: 'images',
      width: 80,
      render: (value: Product['images']) => `${value.length} 张`,
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 180,
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: '操作',
      width: 150,
      render: (_: unknown, row: Product) => (
        <Space size={4}>
          <Link to={`/products/${row.id}`}>
            <Button size="small">编辑</Button>
          </Link>
          <Popconfirm
            title={`删除商品 ${row.code}？`}
            description="SKU 会级联删除；在售商品需先下架。"
            onConfirm={() => remove(row)}
          >
            <Button size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title="商品管理"
      extra={
        <Button type="primary" onClick={() => navigate('/products/new')}>
          新建商品
        </Button>
      }
    >
      <Space wrap style={{ marginBottom: 12 }}>
        <Input
          allowClear
          placeholder="按标题或货号搜索"
          value={keywordInput}
          onChange={(event) => setKeywordInput(event.target.value)}
          onPressEnter={search}
          style={{ width: 240 }}
        />
        <Select
          allowClear
          placeholder="全部状态"
          value={statusInput}
          onChange={(value: ProductStatus | undefined) => setStatusInput(value)}
          options={STATUS_OPTIONS}
          style={{ width: 140 }}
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
          pageSize: PAGE_SIZE,
          total,
          showSizeChanger: false,
          onChange: (nextPage) => setPage(nextPage),
        }}
        locale={{ emptyText: '暂无商品，点击右上角新建' }}
      />
    </Card>
  );
}
