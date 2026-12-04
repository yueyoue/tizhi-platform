import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const INVOICE_TITLE_TYPES = ['personal', 'company'] as const;
export const INVOICE_STATUSES = ['applied', 'issuing', 'issued', 'failed', 'cancelled'] as const;

/**
 * 发票申请：只收抬头/税号/邮箱/手机号；金额一律由服务端按订单实付减退款计算（S1），
 * 请求体里的 amount/price 字段会被 schema 丢弃。
 */
export const invoiceApplySchema = z
  .object({
    titleType: z.enum(INVOICE_TITLE_TYPES).default('personal'),
    title: z.string().trim().min(2, '发票抬头至少 2 个字符').max(80),
    taxNo: z.string().trim().max(32).optional(),
    email: z.string().trim().email('邮箱格式不正确').max(120),
    phone: z
      .string()
      .trim()
      .regex(/^1[3-9]\d{9}$/, '手机号格式不正确')
      .optional(),
  })
  .refine((value) => value.titleType !== 'company' || Boolean(value.taxNo), {
    message: '企业抬头必须填写税号',
    path: ['taxNo'],
  })
  .refine((value) => value.titleType === 'company' || !value.taxNo, {
    message: '个人抬头不填写税号',
    path: ['taxNo'],
  });

export function parseInvoiceBody(body: unknown): z.infer<typeof invoiceApplySchema> {
  const parsed = invoiceApplySchema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class InvoiceDto {
  @ApiProperty() id!: string;
  @ApiProperty() invoiceNo!: string;
  @ApiProperty() orderId!: string;
  @ApiProperty({ enum: INVOICE_TITLE_TYPES }) titleType!: string;
  @ApiProperty() title!: string;
  @ApiPropertyOptional() taxNo?: string | null;
  @ApiProperty() email!: string;
  @ApiPropertyOptional() phone?: string | null;
  @ApiProperty({ description: '开票金额（分），服务端计算（S1）' }) amountCents!: number;
  @ApiProperty({ enum: INVOICE_STATUSES }) status!: string;
  @ApiProperty() provider!: string;
  @ApiPropertyOptional() providerInvoiceNo?: string | null;
  @ApiPropertyOptional() downloadUrl?: string | null;
  @ApiPropertyOptional() failReason?: string | null;
  @ApiProperty() appliedAt!: string;
  @ApiPropertyOptional() issuedAt?: string | null;
}
