import { request } from './client';

/** §4.5 客观属性标签 7 类：类型是枚举，功效类词由服务端合规引擎拦在名称层 */
export type ProductTagType =
  'category' | 'ingredient' | 'spec' | 'process' | 'taste' | 'scene' | 'age';

export const TAG_TYPE_LABELS: Record<ProductTagType, string> = {
  category: '品类',
  ingredient: '成分',
  spec: '规格',
  process: '工艺',
  taste: '口味',
  scene: '食用场景',
  age: '适用年龄段',
};

export const TAG_TYPE_OPTIONS = (Object.keys(TAG_TYPE_LABELS) as ProductTagType[]).map((value) => ({
  value,
  label: TAG_TYPE_LABELS[value],
}));

export interface ProductCategory {
  id: string;
  code: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductTag {
  id: string;
  code: string;
  name: string;
  type: ProductTagType;
  sortOrder: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInput {
  code: string;
  name: string;
  parentId?: string | null;
  sortOrder?: number;
  enabled?: boolean;
}

export interface TagInput {
  code: string;
  name: string;
  type: ProductTagType;
  sortOrder?: number;
  enabled?: boolean;
}

export function fetchCategories(): Promise<{ items: ProductCategory[] }> {
  return request<{ items: ProductCategory[] }>('/admin/product-categories');
}

export function createCategory(input: CategoryInput): Promise<ProductCategory> {
  return request<ProductCategory>('/admin/product-categories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCategory(
  id: string,
  input: Partial<CategoryInput>,
): Promise<ProductCategory> {
  return request<ProductCategory>(`/admin/product-categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteCategory(id: string): Promise<ProductCategory> {
  return request<ProductCategory>(`/admin/product-categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchTags(query: { type?: ProductTagType; keyword?: string } = {}): Promise<{
  items: ProductTag[];
  total: number;
}> {
  const params = new URLSearchParams();
  if (query.type) {
    params.set('type', query.type);
  }
  if (query.keyword) {
    params.set('keyword', query.keyword);
  }
  const suffix = params.toString();
  return request<{ items: ProductTag[]; total: number }>(
    `/admin/product-tags${suffix ? `?${suffix}` : ''}`,
  );
}

export function createTag(input: TagInput): Promise<ProductTag> {
  return request<ProductTag>('/admin/product-tags', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateTag(id: string, input: Partial<TagInput>): Promise<ProductTag> {
  return request<ProductTag>(`/admin/product-tags/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteTag(id: string): Promise<ProductTag> {
  return request<ProductTag>(`/admin/product-tags/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/** 商品挂分类与标签：categoryId 传 null 取消分类；tagIds 传空数组清空标签 */
export function setProductTaxonomy(
  productId: string,
  input: { categoryId?: string | null; tagIds?: string[] },
): Promise<unknown> {
  return request<unknown>(`/admin/products/${encodeURIComponent(productId)}/taxonomy`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}
