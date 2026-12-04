import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

import { ORDER_STATUSES } from '../order-state';

/** 下单明细：items 省略时取本人购物车全部条目 */
export const orderLineSchema = z.object({
  skuId: z.string().min(1, '缺少 skuId').max(64),
  quantity: z.number().int('数量必须为整数').min(1).max(99),
});

export const orderPreviewSchema = z.object({
  items: z.array(orderLineSchema).min(1).max(50).optional(),
});

export const orderCreateSchema = z.object({
  items: z.array(orderLineSchema).min(1).max(50).optional(),
  receiverName: z.string().min(1, '请填写收货人').max(40),
  receiverPhone: z.string().regex(/^1[3-9]\d{9}$/, '收货手机号格式不正确'),
  receiverAddress: z.string().min(5, '收货地址至少 5 个字').max(200),
  remark: z.string().max(200).optional(),
  /** 幂等键：同一用户重复提交返回同一订单，不重复扣库存（S3 防重复下单） */
  idempotencyKey: z.string().min(8).max(64).optional(),
});

export const orderListQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const adminOrderListQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  /** 订单号 / 收货人 / 收货手机号关键字（后台检索） */
  keyword: z.string().trim().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const orderTransitionSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export function parseOrderBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class OrderItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() productId!: string;
  @ApiProperty() skuId!: string;
  @ApiProperty({ description: '下单时的商品标题快照' }) productTitle!: string;
  @ApiProperty({ description: '下单时的规格快照' }) spec!: string;
  @ApiProperty({ description: '下单时的单价快照（分）' }) unitPriceCents!: number;
  @ApiProperty() quantity!: number;
  @ApiProperty() subtotalCents!: number;
  @ApiPropertyOptional() imageKey?: string | null;
  @ApiProperty({ description: '累计已退数量（≤ quantity）' }) refundedQuantity!: number;
}

export class OrderDto {
  @ApiProperty() id!: string;
  @ApiProperty() orderNo!: string;
  @ApiProperty({ enum: ORDER_STATUSES }) status!: string;
  @ApiProperty({ description: '商品金额合计（分），服务端计算（S1）' }) totalAmountCents!: number;
  @ApiProperty({ description: '累计已退款金额（分）' }) refundedAmountCents!: number;
  @ApiProperty({ description: '收货人姓名快照' }) receiverName!: string;
  @ApiProperty({ description: '收货手机号快照' }) receiverPhone!: string;
  @ApiProperty({ description: '收货地址快照' }) receiverAddress!: string;
  @ApiPropertyOptional() remark?: string | null;
  @ApiProperty({ type: [OrderItemDto] }) items!: OrderItemDto[];
  @ApiProperty() createdAt!: string;
  @ApiPropertyOptional() paidAt?: string | null;
  @ApiPropertyOptional() shippedAt?: string | null;
  @ApiPropertyOptional() completedAt?: string | null;
  @ApiPropertyOptional() cancelledAt?: string | null;
}

export class OrderListDto {
  @ApiProperty({ type: [OrderDto] }) items!: OrderDto[];
  @ApiProperty() total!: number;
}

export class OrderPreviewItemDto {
  @ApiProperty() skuId!: string;
  @ApiProperty() productId!: string;
  @ApiProperty() productTitle!: string;
  @ApiProperty() spec!: string;
  @ApiProperty({ description: '服务端单价（分）' }) unitPriceCents!: number;
  @ApiProperty() quantity!: number;
  @ApiProperty() subtotalCents!: number;
  @ApiPropertyOptional() imageKey?: string | null;
}

export class OrderPreviewDto {
  @ApiProperty({ description: '单商户自营，销售方恒为平台主体' }) seller!: string;
  @ApiProperty({ type: [OrderPreviewItemDto] }) items!: OrderPreviewItemDto[];
  @ApiProperty({ description: '合计金额（分），服务端计算（S1）' }) totalAmountCents!: number;
}
