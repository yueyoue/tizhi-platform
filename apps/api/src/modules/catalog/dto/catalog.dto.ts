import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

/**
 * §4.5 客观属性标签体系的 7 种类型：品类 / 成分 / 规格 / 工艺 / 口味 / 食用场景 / 适用年龄段。
 * 类型是枚举而不是自由文本，运营加的标签只能落在 7 类里，功效类词由合规引擎拦在名称层。
 */
export const PRODUCT_TAG_TYPES = [
  'category',
  'ingredient',
  'spec',
  'process',
  'taste',
  'scene',
  'age',
] as const;

const codeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/, '编码仅允许字母/数字/下划线/中划线');

export const categoryCreateSchema = z.object({
  code: codeSchema,
  name: z.string().min(1, '分类名称不能为空').max(40),
  parentId: z.string().max(64).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  enabled: z.boolean().default(true),
});

export const categoryUpdateSchema = z
  .object({
    code: codeSchema.optional(),
    name: z.string().min(1).max(40).optional(),
    parentId: z.string().max(64).nullable().optional(),
    sortOrder: z.number().int().min(0).max(9999).optional(),
    enabled: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: '至少提供一个可更新字段' });

export const tagCreateSchema = z.object({
  code: codeSchema,
  name: z.string().min(1, '标签名称不能为空').max(40),
  type: z.enum(PRODUCT_TAG_TYPES),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  enabled: z.boolean().default(true),
});

export const tagUpdateSchema = z
  .object({
    code: codeSchema.optional(),
    name: z.string().min(1).max(40).optional(),
    type: z.enum(PRODUCT_TAG_TYPES).optional(),
    sortOrder: z.number().int().min(0).max(9999).optional(),
    enabled: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: '至少提供一个可更新字段' });

export const tagListQuerySchema = z.object({
  type: z.enum(PRODUCT_TAG_TYPES).optional(),
  keyword: z.string().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

/** 商品挂分类 / 标签：categoryId 传 null 表示取消分类，tagIds 传空数组表示清空标签 */
export const productTaxonomySchema = z.object({
  categoryId: z.string().max(64).nullable().optional(),
  tagIds: z.array(z.string().max(64)).max(30).optional(),
});

export function parseCatalogBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class ProductCategoryDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional() parentId?: string | null;
  @ApiProperty() sortOrder!: number;
  @ApiProperty() enabled!: boolean;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class ProductCategoryListDto {
  @ApiProperty({ type: [ProductCategoryDto] }) items!: ProductCategoryDto[];
}

export class ProductTagRefDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: PRODUCT_TAG_TYPES }) type!: string;
}

export class ProductTagDto extends ProductTagRefDto {
  @ApiProperty() sortOrder!: number;
  @ApiProperty() enabled!: boolean;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class ProductTagListDto {
  @ApiProperty({ type: [ProductTagDto] }) items!: ProductTagDto[];
  @ApiProperty() total!: number;
}
