import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const PAYMENT_CHANNELS = ['wechat', 'alipay', 'mock'] as const;
export const PAYMENT_TRADE_TYPES = ['APP', 'JSAPI'] as const;
export const PAYMENT_STATUSES = ['pending', 'succeeded', 'failed', 'closed'] as const;

/**
 * 创建支付单：金额不由客户端提供（S1），请求体里的 amount/price 字段会被 schema 丢弃。
 * JSAPI 必须带 openId（验收硬条件），DTO 先拦一次，Provider 再兜一次。
 */
export const paymentCreateSchema = z
  .object({
    orderId: z.string().min(1, '缺少 orderId').max(64),
    tradeType: z.enum(PAYMENT_TRADE_TYPES).default('APP'),
    openId: z.string().min(1).max(128).optional(),
  })
  .refine((value) => value.tradeType !== 'JSAPI' || Boolean(value.openId), {
    message: 'JSAPI 支付必须提供 openId',
    path: ['openId'],
  });

/** Mock 通道结果注入（仅 mock 通道可用）：success 推进订单已支付，fail 保留待支付 */
export const paymentMockResultSchema = z.object({
  result: z.enum(['success', 'fail']),
  reason: z.string().max(200).optional(),
});

export function parsePaymentBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class PaymentDto {
  @ApiProperty() id!: string;
  @ApiProperty() paymentNo!: string;
  @ApiProperty() orderId!: string;
  @ApiProperty() orderNo!: string;
  @ApiProperty({ enum: PAYMENT_CHANNELS }) channel!: string;
  @ApiProperty({ enum: PAYMENT_TRADE_TYPES }) tradeType!: string;
  @ApiProperty({ description: '金额（分）：取自订单，客户端不可指定（S1）' }) amountCents!: number;
  @ApiProperty({ enum: PAYMENT_STATUSES }) status!: string;
  @ApiPropertyOptional({ description: '第三方交易号（Mock 为 MOCK-<paymentNo>）' })
  providerTradeNo?: string | null;
  @ApiPropertyOptional({ description: '调起支付参数（Mock 为占位参数）' })
  payParams?: Record<string, unknown> | null;
  @ApiPropertyOptional() failReason?: string | null;
  @ApiProperty() createdAt!: string;
  @ApiPropertyOptional() paidAt?: string | null;
  @ApiPropertyOptional() closedAt?: string | null;
}
