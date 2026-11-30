/**
 * 订单状态机（T3.4，需求 §4.3.1；安全验收 S3「订单状态机服务端单控」）。
 *
 * 纯常量 + 纯函数，无 IO：跳转白名单只有这一份，服务层和后台接口都从这里取，
 * 不允许在 controller / 前端各写一套。只前进不回退，终态不可再流转。
 */

export const ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'shipped',
  'completed',
  'cancelled',
  'refunding',
  'refunded',
] as const;

export type OrderStatusValue = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatusValue, string> = {
  pending_payment: '待支付',
  paid: '已支付',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
  refunding: '退款中',
  refunded: '已退款',
};

/**
 * 允许的跳转：
 * - 待支付 → 已支付（T3.5 支付回调）/ 已取消（用户取消或超时关单）
 * - 已支付 → 已发货（T3.7 发货单）
 * - 已发货 → 已完成（用户确认收货）
 * - 已完成 / 已取消 为终态
 *
 * 已支付订单的取消必须走退款（T3.8），不在此处开口子。
 */
export const ORDER_TRANSITIONS: Record<OrderStatusValue, readonly OrderStatusValue[]> = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['shipped', 'refunding'],
  shipped: ['completed', 'refunding'],
  completed: ['refunding'],
  cancelled: [],
  /// 售后拒绝或部分退完成：回退到申请前状态；全额退完成：refunded
  refunding: ['refunded', 'paid', 'shipped', 'completed'],
  refunded: [],
};

export function canTransition(from: OrderStatusValue, to: OrderStatusValue): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function allowedTransitions(from: OrderStatusValue): readonly OrderStatusValue[] {
  return ORDER_TRANSITIONS[from];
}

export function statusLabel(status: OrderStatusValue): string {
  return ORDER_STATUS_LABELS[status];
}
