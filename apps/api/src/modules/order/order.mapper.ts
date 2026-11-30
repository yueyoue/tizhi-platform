import type { OrderWithItems } from './order.service';
import { OrderDto, OrderItemDto } from './dto/order.dto';

export function toItemDto(item: OrderWithItems['items'][number]): OrderItemDto {
  return {
    id: item.id,
    productId: item.productId,
    skuId: item.skuId,
    productTitle: item.productTitle,
    spec: item.spec,
    unitPriceCents: item.unitPriceCents,
    quantity: item.quantity,
    subtotalCents: item.subtotalCents,
    imageKey: item.imageKey,
    refundedQuantity: item.refundedQuantity,
  };
}

export function toOrderDto(order: OrderWithItems): OrderDto {
  return {
    id: order.id,
    orderNo: order.orderNo,
    status: order.status,
    totalAmountCents: order.totalAmountCents,
    refundedAmountCents: order.refundedAmountCents,
    receiverName: order.receiverName,
    receiverPhone: order.receiverPhone,
    receiverAddress: order.receiverAddress,
    remark: order.remark,
    items: order.items.map((item) => toItemDto(item)),
    createdAt: order.createdAt.toISOString(),
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
    completedAt: order.completedAt ? order.completedAt.toISOString() : null,
    cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
  };
}
