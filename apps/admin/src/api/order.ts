import { request } from './client';

/** 订单管理（T3.12）：后台只走 order:read / order:write 接口，金额一律以服务端返回为准 */
export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_payment: '待支付',
  paid: '已支付',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
  refunding: '退款中',
  refunded: '已退款',
};

export const AFTER_SALE_STATUS_LABELS: Record<string, string> = {
  applied: '待审核',
  approved: '已通过',
  refunding: '退款中',
  refunded: '已退款',
  rejected: '已拒绝',
};

export const AFTER_SALE_TYPE_LABELS: Record<string, string> = {
  refund_only: '仅退款',
  return_refund: '退货退款',
};

export interface OrderItem {
  id: string;
  productId: string;
  skuId: string;
  productTitle: string;
  spec: string;
  unitPriceCents: number;
  quantity: number;
  subtotalCents: number;
  refundedQuantity: number;
}

export interface Order {
  id: string;
  orderNo: string;
  status: string;
  totalAmountCents: number;
  refundedAmountCents: number;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  remark?: string | null;
  items: OrderItem[];
  createdAt: string;
  paidAt?: string | null;
  shippedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
}

export interface Shipment {
  id: string;
  shipmentNo: string;
  orderId: string;
  carrier: string;
  carrierName?: string | null;
  trackingNo: string;
  status: string;
  shippedAt: string;
}

export interface AfterSaleItem {
  orderItemId: string;
  productTitle: string;
  spec: string;
  quantity: number;
  amountCents: number;
}

export interface AfterSale {
  id: string;
  afterSaleNo: string;
  orderId: string;
  type: string;
  status: string;
  reason: string;
  description?: string | null;
  amountCents: number;
  items: AfterSaleItem[];
  fromStatus: string;
  rejectReason?: string | null;
  appliedAt: string;
  refundedAt?: string | null;
}

export interface Paged<T> {
  items: T[];
  total: number;
}

function queryString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export function fetchAdminOrders(params: {
  status?: string;
  keyword?: string;
  limit: number;
  offset: number;
}): Promise<Paged<Order>> {
  return request<Paged<Order>>(`/admin/orders${queryString(params)}`);
}

export function fetchAdminOrder(id: string): Promise<Order> {
  return request<Order>(`/admin/orders/${encodeURIComponent(id)}`);
}

export function fetchShipments(orderId: string): Promise<Paged<Shipment>> {
  return request<Paged<Shipment>>(`/admin/orders/${encodeURIComponent(orderId)}/shipments`);
}

export function shipOrder(
  orderId: string,
  input: { carrier: string; carrierName?: string; trackingNo: string },
): Promise<Shipment> {
  return request<Shipment>(`/admin/orders/${encodeURIComponent(orderId)}/ship`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function transitionOrder(orderId: string, status: string): Promise<Order> {
  return request<Order>(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'POST',
    body: JSON.stringify({ status }),
  });
}

export function fetchAdminAfterSales(params: {
  status?: string;
  type?: string;
  orderId?: string;
  limit: number;
  offset: number;
}): Promise<Paged<AfterSale>> {
  return request<Paged<AfterSale>>(`/admin/after-sales${queryString(params)}`);
}

export function reviewAfterSale(
  id: string,
  action: 'approve' | 'reject',
  reason?: string,
): Promise<AfterSale> {
  return request<AfterSale>(`/admin/after-sales/${encodeURIComponent(id)}/review`, {
    method: 'POST',
    body: JSON.stringify({ action, ...(reason ? { reason } : {}) }),
  });
}

/** 金额只展示服务端返回值；前端不重算、不推断状态 */
export function formatCents(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}
