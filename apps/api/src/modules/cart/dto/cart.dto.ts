import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

/** 单 SKU 数量上限（前端/客户端不可绕过，服务端校验） */
export const CART_MAX_QUANTITY = 99;

export const cartAddSchema = z.object({
  skuId: z.string().min(1, '缺少 skuId').max(64),
  quantity: z
    .number()
    .int('数量必须为整数')
    .min(1, `数量必须为 1-${CART_MAX_QUANTITY}`)
    .max(CART_MAX_QUANTITY, `数量必须为 1-${CART_MAX_QUANTITY}`)
    .default(1),
});

export const cartQuantitySchema = z.object({
  quantity: z
    .number()
    .int('数量必须为整数')
    .min(1, `数量必须为 1-${CART_MAX_QUANTITY}`)
    .max(CART_MAX_QUANTITY, `数量必须为 1-${CART_MAX_QUANTITY}`),
});

export function parseCartBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

/**
 * 失效原因（读取时实时判定，不落库）：
 * - product_not_on_sale：商品下架/未上架（验收「下架商品自动标记失效」）
 * - sku_disabled：该规格停用
 * - out_of_stock：库存为 0
 * - insufficient_stock：库存少于购物车数量（提示可购数量，不自动改数量）
 */
export const CART_INVALID_REASONS = [
  'product_not_on_sale',
  'sku_disabled',
  'out_of_stock',
  'insufficient_stock',
] as const;

export class CartItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() skuId!: string;
  @ApiProperty() productId!: string;
  @ApiProperty() productTitle!: string;
  @ApiProperty({ description: '规格组合' }) spec!: string;
  @ApiProperty({ description: '单价（分）：一律服务端价，客户端价格不参与计算（S1）' })
  priceCents!: number;
  @ApiProperty() quantity!: number;
  @ApiProperty({ description: '当前库存' }) stock!: number;
  @ApiProperty({ description: '是否可结算（下架/停用/无货/库存不足为 false）' }) valid!: boolean;
  @ApiPropertyOptional({
    enum: CART_INVALID_REASONS,
    description: '失效原因，valid=true 时为 null',
  })
  invalidReason?: string | null;
}

export class CartSummaryDto {
  @ApiProperty({ description: '条目数（含失效）' }) itemCount!: number;
  @ApiProperty({ description: '有效项数量合计' }) totalQuantity!: number;
  @ApiProperty({ description: '有效项金额合计（分），服务端计算（S1）' }) totalAmountCents!: number;
  @ApiProperty({ description: '失效条目数' }) invalidCount!: number;
}

export class CartDto {
  @ApiProperty({ type: [CartItemDto] }) items!: CartItemDto[];
  @ApiProperty({ type: CartSummaryDto }) summary!: CartSummaryDto;
}
