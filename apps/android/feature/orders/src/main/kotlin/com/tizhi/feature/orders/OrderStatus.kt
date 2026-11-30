package com.tizhi.feature.orders

/** 订单状态（服务端枚举）→ 用户可读文案；未知值原样返回，避免吞掉新状态 */
internal fun statusLabel(status: String): String = when (status) {
    "pending_payment" -> "待支付"
    "paid" -> "已支付"
    "shipped" -> "已发货"
    "completed" -> "已完成"
    "cancelled" -> "已取消"
    "refunding" -> "退款中"
    "refunded" -> "已退款"
    else -> status
}

/** 运单状态（服务端枚举）→ 用户可读文案 */
internal fun shipmentStatusLabel(status: String): String = when (status) {
    "shipped" -> "已发货"
    "in_transit" -> "运输中"
    "delivered" -> "已签收"
    "returned" -> "已退回"
    else -> status
}

/** 列表筛选：null 表示不传 status（全部） */
internal val ORDER_FILTERS: List<Pair<String?, String>> = listOf(
    null to "全部",
    "pending_payment" to "待支付",
    "paid" to "已支付",
    "shipped" to "已发货",
    "completed" to "已完成",
)

/** 金额展示：分 → 元，整数元省略小数位（金额始终来自服务端） */
internal fun formatPrice(cents: Int): String {
    val yuan = cents / 100
    val fen = cents % 100
    return if (fen == 0) "¥$yuan" else "¥$yuan.${fen.toString().padStart(2, '0')}"
}

/** ISO 时间只展示日期部分（演示列表够用） */
internal fun shortDate(iso: String): String = if (iso.length >= 10) iso.substring(0, 10) else iso
