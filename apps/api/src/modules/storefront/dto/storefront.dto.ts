import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

import { PRODUCT_TAG_TYPES } from '../../catalog/dto/catalog.dto';

/** 前台商品列表查询：只查在售（服务层固定 status=on_sale），分页上限 50 */
export const storefrontListQuerySchema = z.object({
  categoryId: z.string().max(64).optional(),
  tagId: z.string().max(64).optional(),
  keyword: z.string().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const storefrontTagsQuerySchema = z.object({
  type: z.enum(PRODUCT_TAG_TYPES).optional(),
});

export function parseStorefrontQuery<S extends z.ZodTypeAny>(
  schema: S,
  query: unknown,
): z.infer<S> {
  const parsed = schema.safeParse(query ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'query'}：${first.message}`);
  }
  return parsed.data;
}

export class StorefrontTagDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: PRODUCT_TAG_TYPES }) type!: string;
}

export class StorefrontImageDto {
  @ApiProperty({ description: '私有桶签名 URL（24h）' }) url!: string;
}

export class StorefrontSkuDto {
  @ApiProperty() id!: string;
  @ApiProperty() spec!: string;
  @ApiProperty({ description: '售价（分）' }) priceCents!: number;
  @ApiProperty() stock!: number;
}

export class StorefrontProductListItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiPropertyOptional() sellingPoint?: string | null;
  @ApiProperty({ description: '可售 SKU 最低价（分）' }) minPriceCents!: number;
  @ApiProperty({ description: '可售 SKU 最高价（分）' }) maxPriceCents!: number;
  @ApiPropertyOptional({ description: '主图签名 URL（无图为 null）' }) imageUrl?: string | null;
  @ApiProperty({ type: [StorefrontTagDto] }) tags!: StorefrontTagDto[];
  @ApiPropertyOptional() categoryId?: string | null;
  @ApiPropertyOptional() categoryName?: string | null;
}

export class StorefrontProductListDto {
  @ApiProperty({ type: [StorefrontProductListItemDto] }) items!: StorefrontProductListItemDto[];
  @ApiProperty() total!: number;
}

export class StorefrontProductDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiPropertyOptional() sellingPoint?: string | null;
  @ApiProperty() detail!: string;
  @ApiProperty({ type: 'object', additionalProperties: { type: 'string' } })
  attributes!: Record<string, string>;
  @ApiProperty({ type: [StorefrontImageDto] }) images!: StorefrontImageDto[];
  @ApiProperty({ type: [StorefrontSkuDto] }) skus!: StorefrontSkuDto[];
  @ApiProperty({ type: [StorefrontTagDto] }) tags!: StorefrontTagDto[];
  @ApiPropertyOptional() categoryId?: string | null;
  @ApiPropertyOptional() categoryName?: string | null;
}

export class StorefrontCategoryDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional() parentId?: string | null;
}

export class StorefrontCategoryListDto {
  @ApiProperty({ type: [StorefrontCategoryDto] }) items!: StorefrontCategoryDto[];
}

export class StorefrontTagListDto {
  @ApiProperty({ type: [StorefrontTagDto] }) items!: StorefrontTagDto[];
}
