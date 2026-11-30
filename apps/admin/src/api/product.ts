import { request } from './client';

/** 商品状态机（服务端枚举）：草稿 → 在售 → 下架；在售商品需先下架才能删除（T3.1） */
export type ProductStatus = 'draft' | 'on_sale' | 'off_shelf';
export type SkuStatus = 'enabled' | 'disabled';

export interface Sku {
  id: string;
  /** 规格组合：商品内唯一，重复保存服务端返回 409 */
  spec: string;
  /** 售价（分）：金额只在服务端落库与流转（安全验收 S1） */
  priceCents: number;
  costCents: number | null;
  stock: number;
  status: SkuStatus;
}

export interface ProductImage {
  /** 对象存储 key（私有桶，不公开读） */
  key: string;
  /** 签名 URL，24h 过期；刷新页面会重新获取 */
  url: string;
}

/** 客观属性标签引用（T3.2）：类型见 api/catalog 的 ProductTagType */
export interface ProductTagRef {
  id: string;
  code: string;
  name: string;
  type: string;
}

export interface Product {
  id: string;
  code: string;
  title: string;
  sellingPoint: string | null;
  detail: string;
  status: ProductStatus;
  images: ProductImage[];
  attributes: Record<string, string>;
  /** 归属分类（T3.2，可空） */
  categoryId: string | null;
  categoryName: string | null;
  /** 客观属性标签（T3.2） */
  tags: ProductTagRef[];
  skus: Sku[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductList {
  items: Product[];
  total: number;
}

export interface ProductListQuery {
  status?: ProductStatus;
  keyword?: string;
  limit?: number;
  offset?: number;
}

export interface ProductCreateInput {
  code: string;
  title: string;
  sellingPoint?: string;
  detail?: string;
  attributes?: Record<string, string>;
}

export interface ProductUpdateInput {
  code?: string;
  title?: string;
  sellingPoint?: string | null;
  detail?: string;
  status?: ProductStatus;
  attributes?: Record<string, string>;
}

export interface SkuInput {
  spec: string;
  priceCents: number;
  costCents?: number | null;
  stock?: number;
  status?: SkuStatus;
}

export interface ProductImageUploadResult {
  key: string;
  url: string;
  size: number;
  contentType: string;
}

export function fetchProducts(query: ProductListQuery): Promise<ProductList> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
  const suffix = params.toString();
  return request<ProductList>(`/admin/products${suffix ? `?${suffix}` : ''}`);
}

export function fetchProduct(id: string): Promise<Product> {
  return request<Product>(`/admin/products/${encodeURIComponent(id)}`);
}

export function createProduct(input: ProductCreateInput): Promise<Product> {
  return request<Product>('/admin/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateProduct(id: string, input: ProductUpdateInput): Promise<Product> {
  return request<Product>(`/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteProduct(id: string): Promise<Product> {
  return request<Product>(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function createSku(productId: string, input: SkuInput): Promise<Product> {
  return request<Product>(`/admin/products/${encodeURIComponent(productId)}/skus`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateSku(
  productId: string,
  skuId: string,
  input: Partial<SkuInput>,
): Promise<Product> {
  return request<Product>(
    `/admin/products/${encodeURIComponent(productId)}/skus/${encodeURIComponent(skuId)}`,
    { method: 'PUT', body: JSON.stringify(input) },
  );
}

export function deleteSku(productId: string, skuId: string): Promise<Product> {
  return request<Product>(
    `/admin/products/${encodeURIComponent(productId)}/skus/${encodeURIComponent(skuId)}`,
    { method: 'DELETE' },
  );
}

/** 图片走 Base64 JSON 上传：服务端再做类型白名单 + 魔数 + 5MB 校验（S6） */
export function uploadProductImage(
  productId: string,
  input: { filename: string; contentType: string; dataBase64: string },
): Promise<ProductImageUploadResult> {
  return request<ProductImageUploadResult>(
    `/admin/products/${encodeURIComponent(productId)}/images`,
    { method: 'POST', body: JSON.stringify(input) },
  );
}

export function deleteProductImage(productId: string, key: string): Promise<Product> {
  return request<Product>(
    `/admin/products/${encodeURIComponent(productId)}/images?key=${encodeURIComponent(key)}`,
    { method: 'DELETE' },
  );
}
