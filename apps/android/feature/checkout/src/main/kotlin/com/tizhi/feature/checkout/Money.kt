package com.tizhi.feature.checkout

/** 金额展示：分 → 元，整数元省略小数位（金额始终来自服务端） */
internal fun formatPrice(cents: Int): String {
    val yuan = cents / 100
    val fen = cents % 100
    return if (fen == 0) "¥$yuan" else "¥$yuan.${fen.toString().padStart(2, '0')}"
}

/** 购物车失效原因（服务端枚举）→ 用户可读文案 */
internal fun invalidReasonLabel(reason: String?): String = when (reason) {
    "product_not_on_sale" -> "商品已下架"
    "sku_disabled" -> "该规格已停用"
    "out_of_stock" -> "已售罄"
    "insufficient_stock" -> "库存不足"
    else -> "暂不可购买"
}
