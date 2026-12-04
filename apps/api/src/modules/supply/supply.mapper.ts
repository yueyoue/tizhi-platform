import type { Settlement, SupplyOrder, SupplyProduct, Supplier } from '@prisma/client';

import { SettlementDto, SupplyOrderDto, SupplyProductDto, SupplierDto } from './dto/supply.dto';

export function toSupplierDto(supplier: Supplier): SupplierDto {
  return {
    id: supplier.id,
    supplierNo: supplier.supplierNo,
    name: supplier.name,
    contactName: supplier.contactName,
    contactPhone: supplier.contactPhone,
    status: supplier.status,
  };
}

export function toSupplyProductDto(product: SupplyProduct): SupplyProductDto {
  return {
    id: product.id,
    supplierId: product.supplierId,
    productId: product.productId,
    supplyPriceCents: product.supplyPriceCents,
    availableStock: product.availableStock,
    status: product.status,
    rejectReason: product.rejectReason,
    qualificationKeys: product.qualificationKeys,
    createdAt: product.createdAt.toISOString(),
  };
}

export function toSupplyOrderDto(order: SupplyOrder): SupplyOrderDto {
  return {
    id: order.id,
    supplyOrderNo: order.supplyOrderNo,
    supplierId: order.supplierId,
    supplyProductId: order.supplyProductId,
    productId: order.productId,
    productTitle: order.productTitle,
    quantity: order.quantity,
    supplyPriceCents: order.supplyPriceCents,
    amountCents: order.amountCents,
    status: order.status,
    carrier: order.carrier,
    trackingNo: order.trackingNo,
    createdAt: order.createdAt.toISOString(),
    shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
    completedAt: order.completedAt ? order.completedAt.toISOString() : null,
  };
}

export function toSettlementDto(settlement: Settlement): SettlementDto {
  return {
    id: settlement.id,
    statementNo: settlement.statementNo,
    supplierId: settlement.supplierId,
    periodStart: settlement.periodStart.toISOString(),
    periodEnd: settlement.periodEnd.toISOString(),
    amountCents: settlement.amountCents,
    deductionCents: settlement.deductionCents,
    invoiceNo: settlement.invoiceNo,
    status: settlement.status,
    createdAt: settlement.createdAt.toISOString(),
  };
}
