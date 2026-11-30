import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const SHIPMENT_STATUSES = ['shipped', 'in_transit', 'delivered', 'returned'] as const;

/** 发货入参：承运商编码 + 物流单号（同承运商下唯一）；单商户整单发货，不接受拆单 */
export const shipmentCreateSchema = z.object({
  carrier: z.string().min(2, '承运商编码至少 2 位').max(20),
  carrierName: z.string().min(1).max(30).optional(),
  trackingNo: z
    .string()
    .min(6, '物流单号至少 6 位')
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, '物流单号仅允许字母/数字/中划线'),
});

export function parseShipmentBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class ShipmentDto {
  @ApiProperty() id!: string;
  @ApiProperty() shipmentNo!: string;
  @ApiProperty() orderId!: string;
  @ApiProperty({ description: '承运商编码（如 SF）' }) carrier!: string;
  @ApiPropertyOptional() carrierName?: string | null;
  @ApiProperty() trackingNo!: string;
  @ApiProperty({ enum: SHIPMENT_STATUSES }) status!: string;
  @ApiProperty() shippedAt!: string;
  @ApiPropertyOptional() deliveredAt?: string | null;
}

export class ShipmentListDto {
  @ApiProperty({ type: [ShipmentDto] }) items!: ShipmentDto[];
  @ApiProperty() total!: number;
}

export class LogisticsEventDto {
  @ApiProperty({ description: '事件时间（ISO）' }) at!: string;
  @ApiProperty() description!: string;
  @ApiPropertyOptional() location?: string | null;
}

export class LogisticsDto {
  @ApiProperty({ type: ShipmentDto }) shipment!: ShipmentDto;
  @ApiProperty({ enum: SHIPMENT_STATUSES }) status!: string;
  @ApiProperty({ type: [LogisticsEventDto] }) events!: LogisticsEventDto[];
}
