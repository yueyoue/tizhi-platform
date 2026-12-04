import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const AFTER_SALE_TYPES = ['refund_only', 'return_refund'] as const;
export const AFTER_SALE_STATUSES = [
  'applied',
  'approved',
  'refunding',
  'refunded',
  'rejected',
] as const;

/**
 * 售后申请：items 只传订单项 id 与数量；金额由服务端按 order_items 单价快照计算（S1），
 * 请求体里的 amount/price 字段会被 schema 丢弃。
 */
export const afterSaleCreateSchema = z.object({
  type: z.enum(AFTER_SALE_TYPES).default('refund_only'),
  reason: z.string().min(2, '请填写售后原因').max(200),
  description: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        orderItemId: z.string().min(1, '缺少 orderItemId').max(64),
        quantity: z.number().int('数量必须为整数').min(1).max(99),
      }),
    )
    .min(1, '至少选择一个订单项')
    .max(50),
});

/** 后台售后列表（T3.12）：按状态/类型筛选，金额仍只由服务端快照计算 */
export const adminAfterSaleListQuerySchema = z.object({
  status: z.enum(AFTER_SALE_STATUSES).optional(),
  type: z.enum(AFTER_SALE_TYPES).optional(),
  orderId: z.string().trim().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const afterSaleReviewSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    reason: z.string().max(200).optional(),
  })
  .refine((value) => value.action !== 'reject' || Boolean(value.reason?.trim()), {
    message: '拒绝售后需填写原因',
    path: ['reason'],
  });

export function parseAfterSaleBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class AfterSaleItemDto {
  @ApiProperty() orderItemId!: string;
  @ApiProperty() skuId!: string;
  @ApiProperty({ description: '下单时的商品标题快照' }) productTitle!: string;
  @ApiProperty({ description: '下单时的规格快照' }) spec!: string;
  @ApiProperty({ description: '下单时的单价快照（分）' }) unitPriceCents!: number;
  @ApiProperty() quantity!: number;
  @ApiProperty() amountCents!: number;
}

export class AfterSaleDto {
  @ApiProperty() id!: string;
  @ApiProperty() afterSaleNo!: string;
  @ApiProperty() orderId!: string;
  @ApiProperty({ enum: AFTER_SALE_TYPES }) type!: string;
  @ApiProperty({ enum: AFTER_SALE_STATUSES }) status!: string;
  @ApiProperty() reason!: string;
  @ApiPropertyOptional() description?: string | null;
  @ApiProperty({ description: '申请退款金额（分），服务端计算（S1）' }) amountCents!: number;
  @ApiProperty({ type: [AfterSaleItemDto] }) items!: AfterSaleItemDto[];
  @ApiProperty({ description: '申请时的订单状态（拒绝/部分退后回退到该状态）' })
  fromStatus!: string;
  @ApiPropertyOptional() rejectReason?: string | null;
  @ApiPropertyOptional() failReason?: string | null;
  @ApiProperty() appliedAt!: string;
  @ApiPropertyOptional() reviewedAt?: string | null;
  @ApiPropertyOptional() refundedAt?: string | null;
}

export class AfterSaleListDto {
  @ApiProperty({ type: [AfterSaleDto] }) items!: AfterSaleDto[];
  @ApiProperty() total!: number;
}
