import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import type { UploadProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  createProduct,
  createSku,
  deleteProductImage,
  deleteSku,
  fetchProduct,
  updateProduct,
  updateSku,
  uploadProductImage,
} from '../../api/product';
import type { Product, ProductStatus, Sku, SkuInput, SkuStatus } from '../../api/product';
import { TAG_TYPE_LABELS, fetchCategories, fetchTags, setProductTaxonomy } from '../../api/catalog';
import type { ProductCategory, ProductTag } from '../../api/catalog';
import {
  ALLOWED_IMAGE_TYPES,
  PRODUCT_ATTRIBUTE_FIELDS,
  centsToYuan,
  collectAttributes,
  formatCents,
  readFileAsBase64,
  validateImageFile,
  yuanToCents,
} from './product-form';

interface ProductFormValues {
  code: string;
  title: string;
  sellingPoint?: string;
  detail?: string;
  status?: ProductStatus;
  attributes?: Record<string, string>;
}

interface SkuFormValues {
  spec: string;
  priceYuan: number;
  costYuan?: number | null;
  stock?: number;
  status?: SkuStatus;
}

type SkuModalState = { mode: 'create' } | { mode: 'edit'; sku: Sku };

const PRODUCT_STATUS_OPTIONS = [
  { value: 'draft', label: '草稿' },
  { value: 'on_sale', label: '在售' },
  { value: 'off_shelf', label: '已下架' },
];

const SKU_STATUS_OPTIONS = [
  { value: 'enabled', label: '启用' },
  { value: 'disabled', label: '停用' },
];

function toFormValues(product: Product): ProductFormValues {
  return {
    code: product.code,
    title: product.title,
    sellingPoint: product.sellingPoint ?? undefined,
    detail: product.detail,
    status: product.status,
    attributes: product.attributes,
  };
}

/**
 * 商品编辑（T3.1-B）：基本信息 + 12 项客观属性 + 图片 + SKU 矩阵。
 *
 * 口径全部由服务端兜底，前端只做前置提示：
 * - 文案保存即过合规引擎（S5，命中即拒，错误文案会显示命中的词与规则）；
 * - 图片 Base64 上传，前端预检类型/大小，服务端再做魔数校验（S6）；
 * - 金额以「元」录入、提交前换算为整数分（S1）；SKU 规格组合唯一由库级唯一键兜底。
 */
export function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id;

  const [form] = Form.useForm<ProductFormValues>();
  const [skuForm] = Form.useForm<SkuFormValues>();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skuModal, setSkuModal] = useState<SkuModalState | null>(null);
  const [skuSaving, setSkuSaving] = useState(false);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [tags, setTags] = useState<ProductTag[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [taxonomySaving, setTaxonomySaving] = useState(false);

  const reload = () => {
    if (!id) {
      return;
    }
    setLoading(true);
    fetchProduct(id)
      .then((res) => {
        setProduct(res);
        setCategoryId(res.categoryId ?? null);
        setTagIds(res.tags.map((tag) => tag.id));
        form.resetFields();
        form.setFieldsValue(toFormValues(res));
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    fetchProduct(id)
      .then((res) => {
        if (!alive) {
          return;
        }
        setProduct(res);
        setCategoryId(res.categoryId ?? null);
        setTagIds(res.tags.map((tag) => tag.id));
        form.resetFields();
        form.setFieldsValue(toFormValues(res));
      })
      .catch((e: Error) => {
        if (alive) {
          setError(e.message);
        }
      })
      .finally(() => {
        if (alive) {
          setLoading(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [id, form]);

  useEffect(() => {
    fetchCategories()
      .then((res) => setCategories(res.items))
      .catch((e: Error) => setError(e.message));
    fetchTags()
      .then((res) => setTags(res.items))
      .catch((e: Error) => setError(e.message));
  }, []);

  /** 分类与标签单独保存：标签整体替换，分类传 null 表示取消（T3.2 接口语义） */
  const saveTaxonomy = async () => {
    if (!product) {
      return;
    }
    setTaxonomySaving(true);
    try {
      const updated = (await setProductTaxonomy(product.id, {
        categoryId,
        tagIds,
      })) as Product;
      setProduct(updated);
      setCategoryId(updated.categoryId ?? null);
      setTagIds(updated.tags.map((tag) => tag.id));
      message.success('分类与标签已保存');
    } catch (e) {
      message.error(e instanceof Error ? e.message : '保存失败');
    } finally {
      setTaxonomySaving(false);
    }
  };

  const save = async (values: ProductFormValues) => {
    setSaving(true);
    setError(null);
    try {
      const title = values.title.trim();
      const sellingPoint = values.sellingPoint?.trim() ?? '';
      const detail = values.detail ?? '';
      const attributes = collectAttributes(values.attributes);
      if (isNew) {
        const created = await createProduct({
          code: values.code.trim(),
          title,
          sellingPoint: sellingPoint || undefined,
          detail,
          attributes,
        });
        message.success('商品已创建，接下来可上传图片、添加 SKU');
        navigate(`/products/${created.id}`, { replace: true });
        return;
      }
      if (!id) {
        throw new Error('缺少商品 ID');
      }
      const updated = await updateProduct(id, {
        code: values.code.trim(),
        title,
        sellingPoint: sellingPoint || null,
        detail,
        attributes,
        ...(values.status ? { status: values.status } : {}),
      });
      setProduct(updated);
      form.resetFields();
      form.setFieldsValue(toFormValues(updated));
      message.success('商品已保存');
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload: UploadProps['beforeUpload'] = (file) => {
    if (!product) {
      return false;
    }
    const problem = validateImageFile(file);
    if (problem) {
      message.error(problem);
      return false;
    }
    setUploading(true);
    readFileAsBase64(file)
      .then((dataBase64) =>
        uploadProductImage(product.id, {
          filename: file.name,
          contentType: file.type,
          dataBase64,
        }),
      )
      .then(() => {
        message.success('图片已上传');
        reload();
      })
      .catch((e: Error) => message.error(e.message))
      .finally(() => setUploading(false));
    return false;
  };

  const removeImage = (key: string) => {
    if (!product) {
      return;
    }
    deleteProductImage(product.id, key)
      .then((res) => {
        setProduct(res);
        message.success('图片已删除');
      })
      .catch((e: Error) => message.error(e.message));
  };

  const openCreateSku = () => {
    skuForm.resetFields();
    skuForm.setFieldsValue({ stock: 0, status: 'enabled' });
    setSkuModal({ mode: 'create' });
  };

  const openEditSku = (sku: Sku) => {
    skuForm.resetFields();
    skuForm.setFieldsValue({
      spec: sku.spec,
      priceYuan: centsToYuan(sku.priceCents),
      costYuan: sku.costCents === null ? undefined : centsToYuan(sku.costCents),
      stock: sku.stock,
      status: sku.status,
    });
    setSkuModal({ mode: 'edit', sku });
  };

  const saveSku = async () => {
    if (!product || !skuModal) {
      return;
    }
    setSkuSaving(true);
    try {
      const values = await skuForm.validateFields();
      const input: SkuInput = {
        spec: values.spec.trim(),
        priceCents: yuanToCents(values.priceYuan, '售价'),
        costCents:
          values.costYuan === undefined || values.costYuan === null
            ? null
            : yuanToCents(values.costYuan, '成本价'),
        stock: values.stock ?? 0,
        status: values.status ?? 'enabled',
      };
      const updated =
        skuModal.mode === 'edit'
          ? await updateSku(product.id, skuModal.sku.id, input)
          : await createSku(product.id, input);
      setProduct(updated);
      message.success(skuModal.mode === 'edit' ? '规格已更新' : '规格已新增');
      setSkuModal(null);
    } catch (e) {
      if (e instanceof Error) {
        message.error(e.message);
      }
    } finally {
      setSkuSaving(false);
    }
  };

  const removeSku = (skuId: string) => {
    if (!product) {
      return;
    }
    deleteSku(product.id, skuId)
      .then((res) => {
        setProduct(res);
        message.success('规格已删除');
      })
      .catch((e: Error) => message.error(e.message));
  };

  const skuColumns: ColumnsType<Sku> = [
    { title: '规格组合', dataIndex: 'spec' },
    {
      title: '售价',
      dataIndex: 'priceCents',
      width: 120,
      render: (value: number) => formatCents(value),
    },
    {
      title: '成本价',
      dataIndex: 'costCents',
      width: 120,
      render: (value: number | null) => formatCents(value),
    },
    { title: '库存', dataIndex: 'stock', width: 90 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (value: SkuStatus) => (
        <Tag color={value === 'enabled' ? 'green' : 'default'}>
          {value === 'enabled' ? '启用' : '停用'}
        </Tag>
      ),
    },
    {
      title: '操作',
      width: 150,
      render: (_: unknown, row: Sku) => (
        <Space size={4}>
          <Button size="small" onClick={() => openEditSku(row)}>
            编辑
          </Button>
          <Popconfirm title="删除该规格？" onConfirm={() => removeSku(row.id)}>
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
      title={isNew ? '新建商品' : `编辑商品${product ? ` · ${product.code}` : ''}`}
      loading={loading}
      extra={
        <Space>
          <Button onClick={() => navigate('/products')}>返回列表</Button>
          <Button type="primary" loading={saving} onClick={() => form.submit()}>
            {isNew ? '创建商品' : '保存商品'}
          </Button>
        </Space>
      }
    >
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="标题 / 卖点 / 详情 / 属性 / 规格保存时会过合规引擎，命中功效词、疾病证候或药品对比等表述将直接拒绝保存。"
      />

      <Form
        form={form}
        layout="vertical"
        onFinish={(values) => void save(values)}
        initialValues={{ status: 'draft', attributes: {} }}
      >
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="code"
              label="货号"
              rules={[
                { required: true, message: '请填写货号' },
                { pattern: /^[A-Za-z0-9_-]+$/, message: '仅允许字母/数字/下划线/中划线' },
              ]}
            >
              <Input placeholder="如 TZ-001" maxLength={64} />
            </Form.Item>
          </Col>
          <Col xs={24} md={16}>
            <Form.Item
              name="title"
              label="商品标题"
              rules={[{ required: true, message: '请填写商品标题' }]}
            >
              <Input maxLength={200} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="sellingPoint" label="卖点（可选）">
          <Input.TextArea rows={2} maxLength={500} showCount />
        </Form.Item>

        <Form.Item name="detail" label="详情">
          <Input.TextArea rows={6} maxLength={50000} showCount />
        </Form.Item>

        {!isNew && (
          <Form.Item
            name="status"
            label="状态"
            extra="上架需至少一个启用状态的 SKU；在售商品需先下架才能删除"
            style={{ maxWidth: 240 }}
          >
            <Select options={PRODUCT_STATUS_OPTIONS} />
          </Form.Item>
        )}

        <Divider orientation="left">客观属性（仅 12 个白名单键）</Divider>
        <Row gutter={16}>
          {PRODUCT_ATTRIBUTE_FIELDS.map((field) => (
            <Col xs={24} sm={12} md={8} key={field.key}>
              <Form.Item name={['attributes', field.key]} label={field.label}>
                <Input maxLength={500} placeholder={field.key} />
              </Form.Item>
            </Col>
          ))}
        </Row>
      </Form>

      {!isNew && product && (
        <>
          <Divider orientation="left">分类与客观属性标签</Divider>
          <Space direction="vertical" style={{ width: '100%', maxWidth: 640 }} size={12}>
            <Select
              allowClear
              placeholder="选择商品分类"
              value={categoryId ?? undefined}
              onChange={(value: string | undefined) => setCategoryId(value ?? null)}
              options={categories.map((item) => ({
                value: item.id,
                label: `${item.name}（${item.code}）`,
              }))}
              style={{ width: '100%' }}
            />
            <Select
              mode="multiple"
              allowClear
              placeholder="选择客观属性标签（品类/成分/规格/工艺/口味/场景/年龄段）"
              value={tagIds}
              onChange={(value: string[]) => setTagIds(value)}
              optionFilterProp="label"
              options={tags.map((tag) => ({
                value: tag.id,
                label: `${tag.name}（${TAG_TYPE_LABELS[tag.type]}）`,
              }))}
              style={{ width: '100%' }}
            />
            <Button loading={taxonomySaving} onClick={() => void saveTaxonomy()}>
              保存分类与标签
            </Button>
          </Space>
        </>
      )}

      {isNew && (
        <Alert
          type="warning"
          showIcon
          message="先创建商品，保存后回到本页即可上传图片、添加 SKU 并上架。"
        />
      )}

      {!isNew && product && (
        <>
          <Divider orientation="left">商品图片（私有桶，签名 URL 24h 有效）</Divider>
          <Space wrap align="start">
            {product.images.map((image) => (
              <Card
                key={image.key}
                size="small"
                style={{ width: 140 }}
                cover={
                  <Image
                    src={image.url}
                    alt={image.key}
                    height={120}
                    style={{ objectFit: 'cover' }}
                  />
                }
              >
                <Popconfirm title="删除这张图片？" onConfirm={() => removeImage(image.key)}>
                  <Button size="small" danger block>
                    删除
                  </Button>
                </Popconfirm>
              </Card>
            ))}
            <Upload
              accept={ALLOWED_IMAGE_TYPES.join(',')}
              showUploadList={false}
              beforeUpload={handleUpload}
              disabled={uploading}
            >
              <Button loading={uploading}>上传图片</Button>
            </Upload>
          </Space>
          <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
            仅 JPEG / PNG / WebP，单张 ≤5MB；服务端会再做类型白名单与魔数校验。
          </Typography.Paragraph>

          <Divider orientation="left">SKU 规格</Divider>
          <Space style={{ marginBottom: 12 }}>
            <Button type="primary" onClick={openCreateSku}>
              新增规格
            </Button>
            <Typography.Text type="secondary">
              规格组合在商品内唯一，重复会被拒绝（409）
            </Typography.Text>
          </Space>
          <Table
            rowKey="id"
            size="small"
            dataSource={product.skus}
            columns={skuColumns}
            pagination={false}
            locale={{ emptyText: '还没有 SKU，商品无法上架' }}
          />
        </>
      )}

      <Modal
        open={skuModal !== null}
        title={skuModal?.mode === 'edit' ? '编辑规格' : '新增规格'}
        onOk={() => void saveSku()}
        confirmLoading={skuSaving}
        onCancel={() => setSkuModal(null)}
        okText="保存"
        cancelText="取消"
      >
        <Form form={skuForm} layout="vertical">
          <Form.Item
            name="spec"
            label="规格组合"
            rules={[{ required: true, message: '请填写规格组合' }]}
            extra="如「250g/袋」「500g 礼盒装」"
          >
            <Input maxLength={120} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="priceYuan"
                label="售价（元）"
                rules={[{ required: true, message: '请填写售价' }]}
              >
                <InputNumber min={0} precision={2} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="costYuan" label="成本价（元，可选）">
                <InputNumber min={0} precision={2} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="stock" label="库存">
                <InputNumber min={0} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="状态">
                <Select options={SKU_STATUS_OPTIONS} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </Card>
  );
}
