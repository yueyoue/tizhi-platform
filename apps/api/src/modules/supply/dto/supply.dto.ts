import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const SUPPLY_PRODUCT_STATUSES = ['draft', 'submitted', 'approved', 'rejected'] as const;
export const SUPPLY_ORDER_STATUSES = ['created', 'shipped', 'completed', 'cancelled'] as const;
export const SETTLEMENT_STATUSES = ['confirmed', 'paid'] as const;

/**
 * 供货商域写入（T3.13，需求 §5.2）。
 *
 * 供货价/可供库存由供货商报，前台售价由平台定；
 * 结算金额与供货单金额一律服务端按快照计算，客户端 amount 字段被 schema 丢弃（S1）；
 * 所有 DTO 不含消费者 user_id / 手机号 / 收货地址（S7）。
 */
export const supplyProductCreateSchema = z.object({
  productId: z.string().trim().min(1, '缺少平台商品 id'),
  supplyPriceCents: z.number().int().min(1, '供货价必须为正整数分'),
  availableStock: z.number().int().min(0).max(1_000_000),
  qualificationKeys: z.array(z.string().trim().min(1).max(128)).max(20).default([]),
});

export const supplyProductReviewSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    reason: z.string().trim().max(200).optional(),
  })
  .refine((value) => value.action !== 'reject' || Boolean(value.reason), {
    message: '拒绝供货商品需填写原因',
    path: ['reason'],
  });

export const supplyOrderCreateSchema = z.object({
  supplyProductId: z.string().trim().min(1, '缺少供货商品 id'),
  quantity: z.number().int().min(1, '采购数量至少 1').max(10_000),
});

export const supplyOrderShipSchema = z.object({
  carrier: z.string().trim().min(2, '承运商编码至少 2 位').max(20),
  trackingNo: z
    .string()
    .trim()
    .min(6, '物流单号至少 6 位')
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, '物流单号仅允许字母/数字/中划线'),
});

export const settlementCreateSchema = z.object({
  supplierId: z.string().trim().min(1),
  periodStart: z.string().datetime('周期开始需为 ISO 时间'),
  periodEnd: z.string().datetime('周期结束需为 ISO 时间'),
  deductionCents: z.number().int().min(0).default(0),
  invoiceNo: z.string().trim().max(64).optional(),
});

export function parseSupplyBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class SupplierDto {
  @ApiProperty() id!: string;
  @ApiProperty() supplierNo!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional() contactName?: string | null;
  @ApiPropertyOptional() contactPhone?: string | null;
  @ApiProperty({ enum: ['active', 'disabled'] }) status!: string;
}

export class SupplyProductDto {
  @ApiProperty() id!: string;
  @ApiProperty() supplierId!: string;
  @ApiProperty() productId!: string;
  @ApiProperty({ description: '供货价（分），不对外展示' }) supplyPriceCents!: number;
  @ApiProperty() availableStock!: number;
  @ApiProperty({ enum: SUPPLY_PRODUCT_STATUSES }) status!: string;
  @ApiPropertyOptional() rejectReason?: string | null;
  @ApiProperty({ type: [String] }) qualificationKeys!: string[];
  @ApiProperty() createdAt!: string;
}

export class SupplyOrderDto {
  @ApiProperty() id!: string;
  @ApiProperty() supplyOrderNo!: string;
  @ApiProperty() supplierId!: string;
  @ApiProperty() supplyProductId!: string;
  @ApiProperty() productId!: string;
  @ApiProperty() productTitle!: string;
  @ApiProperty() quantity!: number;
  @ApiProperty() supplyPriceCents!: number;
  @ApiProperty({ description: '采购金额（分），服务端按供货价快照 × 数量计算' })
  amountCents!: number;
  @ApiProperty({ enum: SUPPLY_ORDER_STATUSES }) status!: string;
  @ApiPropertyOptional() carrier?: string | null;
  @ApiPropertyOptional() trackingNo?: string | null;
  @ApiProperty() createdAt!: string;
  @ApiPropertyOptional() shippedAt?: string | null;
  @ApiPropertyOptional() completedAt?: string | null;
}

export class SettlementDto {
  @ApiProperty() id!: string;
  @ApiProperty() statementNo!: string;
  @ApiProperty() supplierId!: string;
  @ApiProperty() periodStart!: string;
  @ApiProperty() periodEnd!: string;
  @ApiProperty({ description: '结算金额（分），服务端按完成供货单汇总' }) amountCents!: number;
  @ApiProperty() deductionCents!: number;
  @ApiPropertyOptional() invoiceNo?: string | null;
  @ApiProperty({ enum: SETTLEMENT_STATUSES }) status!: string;
  @ApiProperty() createdAt!: string;
}

export class SupplyProductListDto {
  @ApiProperty({ type: [SupplyProductDto] }) items!: SupplyProductDto[];
  @ApiProperty() total!: number;
}

export class SupplyOrderListDto {
  @ApiProperty({ type: [SupplyOrderDto] }) items!: SupplyOrderDto[];
  @ApiProperty() total!: number;
}

export class SettlementListDto {
  @ApiProperty({ type: [SettlementDto] }) items!: SettlementDto[];
  @ApiProperty() total!: number;
}
