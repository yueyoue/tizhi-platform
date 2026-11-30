import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

/** Mock 回调体（仅 mock 通道开放）：用于本地/CI 复现「重复回调」与失败路径 */
export const mockCallbackSchema = z.object({
  paymentNo: z.string().min(1, '缺少 paymentNo').max(64),
  result: z.enum(['success', 'fail']),
  /** 可选：用于验证金额校验分支（与支付单金额不一致会被拒） */
  amountCents: z.number().int().min(0).max(100_000_000).optional(),
  transactionId: z.string().min(1).max(64).optional(),
  reason: z.string().max(200).optional(),
});

export const reconcileSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式应为 YYYY-MM-DD')
    .optional(),
});

export class PaymentCallbackAckDto {
  @ApiProperty({ enum: ['SUCCESS'], description: '回调应答码（微信要求 200 + SUCCESS）' })
  code!: 'SUCCESS';
}

export class PaymentReconcileMismatchDto {
  @ApiProperty() paymentNo!: string;
  @ApiProperty() localStatus!: string;
  @ApiProperty() providerStatus!: string;
}

export class PaymentReconcileErrorDto {
  @ApiProperty() paymentNo!: string;
  @ApiProperty() message!: string;
}

export class PaymentReconcileResultDto {
  @ApiProperty() date!: string;
  @ApiProperty() channel!: string;
  @ApiProperty({ description: 'Mock 通道无对账单时明确跳过（不误报差异）' }) skipped!: boolean;
  @ApiPropertyOptional() reason?: string | null;
  @ApiProperty() localTotal!: number;
  @ApiProperty() localSucceeded!: number;
  @ApiProperty() localPending!: number;
  @ApiProperty() checked!: number;
  @ApiProperty() matched!: number;
  @ApiProperty({ type: [PaymentReconcileMismatchDto] })
  mismatches!: PaymentReconcileMismatchDto[];
  @ApiProperty({ type: [PaymentReconcileErrorDto] }) errors!: PaymentReconcileErrorDto[];
}

export function parseCallbackBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}
