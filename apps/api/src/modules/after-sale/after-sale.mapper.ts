import type { AfterSale } from '@prisma/client';

import { AfterSaleDto, AfterSaleItemDto } from './dto/after-sale.dto';

export function toAfterSaleDto(afterSale: AfterSale): AfterSaleDto {
  return {
    id: afterSale.id,
    afterSaleNo: afterSale.afterSaleNo,
    orderId: afterSale.orderId,
    type: afterSale.type,
    status: afterSale.status,
    reason: afterSale.reason,
    description: afterSale.description,
    amountCents: afterSale.amountCents,
    items: afterSale.items as unknown as AfterSaleItemDto[],
    fromStatus: afterSale.fromStatus,
    rejectReason: afterSale.rejectReason,
    failReason: afterSale.failReason,
    appliedAt: afterSale.appliedAt.toISOString(),
    reviewedAt: afterSale.reviewedAt ? afterSale.reviewedAt.toISOString() : null,
    refundedAt: afterSale.refundedAt ? afterSale.refundedAt.toISOString() : null,
  };
}
