import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';

import {
  TAG_TYPE_LABELS,
  TAG_TYPE_OPTIONS,
  createCategory,
  createTag,
  deleteCategory,
  deleteTag,
  fetchCategories,
  fetchTags,
  updateCategory,
  updateTag,
} from '../../api/catalog';
import type {
  CategoryInput,
  ProductCategory,
  ProductTag,
  ProductTagType,
  TagInput,
} from '../../api/catalog';

interface CategoryNode extends ProductCategory {
  children?: CategoryNode[];
}

interface CategoryFormValues {
  code: string;
  name: string;
  parentId?: string | null;
  sortOrder?: number;
  enabled?: boolean;
}

interface TagFormValues {
  code: string;
  name: string;
  type: ProductTagType;
  sortOrder?: number;
  enabled?: boolean;
}

function buildTree(items: ProductCategory[]): CategoryNode[] {
  const map = new Map<string, CategoryNode>();
  for (const item of items) {
    map.set(item.id, { ...item });
  }
  const roots: CategoryNode[] = [];
  for (const node of map.values()) {
    const parent = node.parentId ? map.get(node.parentId) : undefined;
    if (parent) {
      parent.children = [...(parent.children ?? []), node];
    } else {
      roots.push(node);
    }
  }
  return roots;
}

/**
 * 分类与客观属性标签（T3.2，需求 §4.5 / §5.1）。
 *
 * 分类是树形导航；标签库只允许 7 类客观属性（品类/成分/规格/工艺/口味/食用场景/适用年龄段），
 * 名称写入时服务端过合规引擎，命中功效词直接拒（页面原样回显命中词与规则名）。
 */
export function CatalogPage() {
  return (
    <Card title="分类与标签">
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="标签只允许客观属性：品类、成分、规格、工艺、口味、食用场景、适用年龄段。功效词（祛湿、健脾、补气、养胃等）在保存时会被合规引擎拒绝。"
      />
      <Tabs
        items={[
          { key: 'categories', label: '商品分类', children: <CategoryPanel /> },
          { key: 'tags', label: '客观属性标签', children: <TagPanel /> },
        ]}
      />
    </Card>
  );
}

function CategoryPanel() {
  const [items, setItems] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ProductCategory | null>(null);
  const [creating, setCreating] = useState<{ parentId: string | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<CategoryFormValues>();

  const load = () => {
    setLoading(true);
    fetchCategories()
      .then((res) => setItems(res.items))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = (parentId: string | null) => {
    setEditing(null);
    setCreating({ parentId });
    form.resetFields();
    form.setFieldsValue({ parentId, sortOrder: 0, enabled: true });
  };

  const openEdit = (row: ProductCategory) => {
    setCreating(null);
    setEditing(row);
    form.resetFields();
    form.setFieldsValue({
      code: row.code,
      name: row.name,
      parentId: row.parentId,
      sortOrder: row.sortOrder,
      enabled: row.enabled,
    });
  };

  const submit = async () => {
    setSaving(true);
    try {
      const values = await form.validateFields();
      if (editing) {
        await updateCategory(editing.id, values as Partial<CategoryInput>);
        message.success('分类已更新');
      } else {
        await createCategory({
          code: values.code.trim(),
          name: values.name.trim(),
          parentId: values.parentId ?? null,
          sortOrder: values.sortOrder ?? 0,
          enabled: values.enabled ?? true,
        });
        message.success('分类已创建');
      }
      setEditing(null);
      setCreating(null);
      load();
    } catch (e) {
      if (e instanceof Error) {
        message.error(e.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = (row: ProductCategory) => {
    deleteCategory(row.id)
      .then(() => {
        message.success('分类已删除');
        load();
      })
      .catch((e: Error) => setError(e.message));
  };

  const columns: ColumnsType<CategoryNode> = [
    { title: '分类名称', dataIndex: 'name' },
    {
      title: '编码',
      dataIndex: 'code',
      width: 180,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
    { title: '排序', dataIndex: 'sortOrder', width: 80 },
    {
      title: '状态',
      dataIndex: 'enabled',
      width: 90,
      render: (value: boolean) => (
        <Tag color={value ? 'green' : 'default'}>{value ? '启用' : '停用'}</Tag>
      ),
    },
    {
      title: '操作',
      width: 240,
      render: (_: unknown, row: CategoryNode) => (
        <Space size={4}>
          <Button size="small" onClick={() => openCreate(row.id)}>
            新增子类
          </Button>
          <Button size="small" onClick={() => openEdit(row)}>
            编辑
          </Button>
          <Popconfirm
            title={`删除分类 ${row.name}？`}
            description="有子分类或商品占用时会拒绝删除。"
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
    <>
      <Space style={{ marginBottom: 12 }}>
        <Button type="primary" onClick={() => openCreate(null)}>
          新增顶级分类
        </Button>
        <Button onClick={load}>刷新</Button>
      </Space>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <Table
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={buildTree(items)}
        columns={columns}
        pagination={false}
        expandable={{ defaultExpandAllRows: true }}
        locale={{ emptyText: '还没有分类' }}
      />

      <Modal
        open={Boolean(editing) || Boolean(creating)}
        title={editing ? '编辑分类' : '新增分类'}
        onOk={() => void submit()}
        confirmLoading={saving}
        onCancel={() => {
          setEditing(null);
          setCreating(null);
        }}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="code"
            label="分类编码"
            rules={[
              { required: true, message: '请填写分类编码' },
              { pattern: /^[A-Za-z0-9_-]+$/, message: '仅允许字母/数字/下划线/中划线' },
            ]}
          >
            <Input maxLength={64} placeholder="如 GRAIN" />
          </Form.Item>
          <Form.Item
            name="name"
            label="分类名称"
            rules={[{ required: true, message: '请填写分类名称' }]}
            extra="名称会过合规引擎，功效类表述会被拒"
          >
            <Input maxLength={40} />
          </Form.Item>
          <Form.Item name="parentId" label="上级分类">
            <Select
              allowClear
              placeholder="不选则为顶级分类"
              options={items
                .filter((item) => item.id !== editing?.id)
                .map((item) => ({ value: item.id, label: item.name }))}
            />
          </Form.Item>
          <Space size={32}>
            <Form.Item name="sortOrder" label="排序">
              <InputNumber min={0} max={9999} precision={0} />
            </Form.Item>
            <Form.Item name="enabled" label="启用" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </>
  );
}

function TagPanel() {
  const [items, setItems] = useState<ProductTag[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<ProductTagType | undefined>(undefined);
  const [keyword, setKeyword] = useState('');
  const [query, setQuery] = useState<{ type?: ProductTagType; keyword?: string }>({});
  const [editing, setEditing] = useState<ProductTag | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<TagFormValues>();

  const load = () => {
    setLoading(true);
    fetchTags(query)
      .then((res) => setItems(res.items))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [query]);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    form.resetFields();
    form.setFieldsValue({ type: 'ingredient', sortOrder: 0, enabled: true });
  };

  const openEdit = (row: ProductTag) => {
    setCreating(false);
    setEditing(row);
    form.resetFields();
    form.setFieldsValue({
      code: row.code,
      name: row.name,
      type: row.type,
      sortOrder: row.sortOrder,
      enabled: row.enabled,
    });
  };

  const submit = async () => {
    setSaving(true);
    try {
      const values = await form.validateFields();
      if (editing) {
        await updateTag(editing.id, values as Partial<TagInput>);
        message.success('标签已更新');
      } else {
        await createTag({
          code: values.code.trim(),
          name: values.name.trim(),
          type: values.type,
          sortOrder: values.sortOrder ?? 0,
          enabled: values.enabled ?? true,
        });
        message.success('标签已创建');
      }
      setEditing(null);
      setCreating(false);
      load();
    } catch (e) {
      if (e instanceof Error) {
        message.error(e.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = (row: ProductTag) => {
    deleteTag(row.id)
      .then(() => {
        message.success('标签已删除');
        load();
      })
      .catch((e: Error) => setError(e.message));
  };

  const columns: ColumnsType<ProductTag> = [
    { title: '标签名称', dataIndex: 'name' },
    {
      title: '编码',
      dataIndex: 'code',
      width: 180,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      width: 120,
      render: (value: ProductTagType) => <Tag>{TAG_TYPE_LABELS[value]}</Tag>,
    },
    { title: '排序', dataIndex: 'sortOrder', width: 80 },
    {
      title: '状态',
      dataIndex: 'enabled',
      width: 90,
      render: (value: boolean) => (
        <Tag color={value ? 'green' : 'default'}>{value ? '启用' : '停用'}</Tag>
      ),
    },
    {
      title: '操作',
      width: 150,
      render: (_: unknown, row: ProductTag) => (
        <Space size={4}>
          <Button size="small" onClick={() => openEdit(row)}>
            编辑
          </Button>
          <Popconfirm
            title={`删除标签 ${row.name}？`}
            description="已挂在商品上的标签需先解绑。"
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
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <Input
          allowClear
          placeholder="按名称或编码搜索"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onPressEnter={() => setQuery({ type: typeFilter, keyword: keyword.trim() || undefined })}
          style={{ width: 220 }}
        />
        <Select
          allowClear
          placeholder="全部类型"
          value={typeFilter}
          onChange={(value: ProductTagType | undefined) => setTypeFilter(value)}
          options={TAG_TYPE_OPTIONS}
          style={{ width: 150 }}
        />
        <Button
          type="primary"
          onClick={() => setQuery({ type: typeFilter, keyword: keyword.trim() || undefined })}
        >
          查询
        </Button>
        <Button type="primary" ghost onClick={openCreate}>
          新增标签
        </Button>
      </Space>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <Table
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={items}
        columns={columns}
        pagination={false}
        locale={{ emptyText: '还没有标签' }}
      />

      <Modal
        open={creating || Boolean(editing)}
        title={editing ? '编辑标签' : '新增标签'}
        onOk={() => void submit()}
        confirmLoading={saving}
        onCancel={() => {
          setCreating(false);
          setEditing(null);
        }}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="type"
            label="标签类型"
            rules={[{ required: true, message: '请选择标签类型' }]}
            extra="只允许客观属性 7 类；功效类表述不能作为标签"
          >
            <Select options={TAG_TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item
            name="name"
            label="标签名称"
            rules={[{ required: true, message: '请填写标签名称' }]}
          >
            <Input maxLength={40} placeholder="如 赤小豆" />
          </Form.Item>
          <Form.Item
            name="code"
            label="标签编码"
            rules={[
              { required: true, message: '请填写标签编码' },
              { pattern: /^[A-Za-z0-9_-]+$/, message: '仅允许字母/数字/下划线/中划线' },
            ]}
          >
            <Input maxLength={64} placeholder="如 ING-BEAN" />
          </Form.Item>
          <Space size={32}>
            <Form.Item name="sortOrder" label="排序">
              <InputNumber min={0} max={9999} precision={0} />
            </Form.Item>
            <Form.Item name="enabled" label="启用" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </>
  );
}
