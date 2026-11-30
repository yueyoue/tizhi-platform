import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

import { ProductTagRefDto } from '../../catalog/dto/catalog.dto';

/** §4.3.2 客观属性键白名单：只允许这 12 个键，杜绝自由字段塞功效表述 */
export const PRODUCT_ATTRIBUTE_KEYS = [
  'ingredients',
  'ingredients_list',
  'net_weight',
  'spec',
  'process',
  'taste',
  'usage',
  'suitable_for',
  'storage',
  'shelf_life',
  'origin',
  'test_report_no',
] as const;

export const productAttributeSchema = z
  .record(z.string(), z.string().max(500))
  .refine(
    (value) =>
      Object.keys(value).every((key) =>
        (PRODUCT_ATTRIBUTE_KEYS as readonly string[]).includes(key),
      ),
    { message: `属性键必须在白名单内：${PRODUCT_ATTRIBUTE_KEYS.join('/')}` },
  );

export const productCreateSchema = z.object({
  code: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, '货号仅允许字母/数字/下划线/中划线'),
  title: z.string().min(1).max(200),
  sellingPoint: z.string().max(500).optional(),
  detail: z.string().max(50_000).default(''),
  attributes: productAttributeSchema.default({}),
});

export const productUpdateSchema = z
  .object({
    code: productCreateSchema.shape.code.optional(),
    title: productCreateSchema.shape.title.optional(),
    sellingPoint: z.string().max(500).nullable().optional(),
    detail: z.string().max(50_000).optional(),
    status: z.enum(['draft', 'on_sale', 'off_shelf']).optional(),
    attributes: productAttributeSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: '至少提供一个可更新字段' });

export const skuCreateSchema = z.object({
  spec: z.string().min(1).max(120),
  priceCents: z.number().int().min(0).max(100_000_000),
  costCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(1_000_000).default(0),
  status: z.enum(['enabled', 'disabled']).default('enabled'),
});

export const skuUpdateSchema = z
  .object({
    spec: skuCreateSchema.shape.spec.optional(),
    priceCents: skuCreateSchema.shape.priceCents.optional(),
    costCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
    stock: skuCreateSchema.shape.stock.optional(),
    status: z.enum(['enabled', 'disabled']).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: '至少提供一个可更新字段' });

export const productListQuerySchema = z.object({
  status: z.enum(['draft', 'on_sale', 'off_shelf']).optional(),
  keyword: z.string().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const productImageUploadSchema = z.object({
  filename: z.string().min(1).max(200),
  contentType: z.string().min(1).max(100),
  dataBase64: z.string().min(1),
});

export const productImageDeleteSchema = z.object({
  key: z.string().min(1).max(500),
});

export function parseProductBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class SkuDto {
  @ApiProperty() id!: string;
  @ApiProperty() spec!: string;
  /** 售价（分）：金额以服务端为准（安全验收 S1） */
  @ApiProperty() priceCents!: number;
  @ApiPropertyOptional() costCents?: number | null;
  @ApiProperty() stock!: number;
  @ApiProperty({ enum: ['enabled', 'disabled'] }) status!: string;
}

export class ProductImageDto {
  @ApiProperty({ description: '对象存储 key（私有桶，不公开读）' }) key!: string;
  @ApiProperty({ description: '签名 URL（有效期 24h）' }) url!: string;
}

export class ProductDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() title!: string;
  @ApiPropertyOptional() sellingPoint?: string | null;
  @ApiProperty() detail!: string;
  @ApiProperty({ enum: ['draft', 'on_sale', 'off_shelf'] }) status!: string;
  @ApiProperty({ type: [ProductImageDto] }) images!: ProductImageDto[];
  @ApiProperty({ type: 'object', additionalProperties: { type: 'string' } })
  attributes!: Record<string, string>;
  @ApiPropertyOptional({ description: '归属分类 id（T3.2）' }) categoryId?: string | null;
  @ApiPropertyOptional({ description: '归属分类名称（展示用）' }) categoryName?: string | null;
  @ApiProperty({ type: [ProductTagRefDto], description: '客观属性标签（T3.2）' })
  tags!: ProductTagRefDto[];
  @ApiProperty({ type: [SkuDto] }) skus!: SkuDto[];
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class ProductListDto {
  @ApiProperty({ type: [ProductDto] }) items!: ProductDto[];
  @ApiProperty() total!: number;
}

export class ProductImageUploadResultDto {
  @ApiProperty() key!: string;
  @ApiProperty() url!: string;
  @ApiProperty() size!: number;
  @ApiProperty() contentType!: string;
}
