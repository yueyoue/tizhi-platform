package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put

/** 购物车条目：价格/库存/是否可结算全部来自服务端实时判定，客户端不本地推算 */
data class CartItem(
    val id: String,
    val skuId: String,
    val productId: String,
    val productTitle: String,
    val spec: String,
    val priceCents: Int,
    val quantity: Int,
    val stock: Int,
    val valid: Boolean,
    val invalidReason: String?,
)

data class CartSummary(
    val itemCount: Int,
    val totalQuantity: Int,
    val totalAmountCents: Int,
    val invalidCount: Int,
)

data class Cart(val items: List<CartItem>, val summary: CartSummary)

/**
 * 购物车（T3.3 接口）：所有写操作都返回完整购物车 + 汇总，客户端直接用返回值覆盖本地状态，
 * 不做本地累加（S1：金额只有服务端一个来源）。
 */
interface CartApi {
    suspend fun current(): Cart

    suspend fun addItem(skuId: String, quantity: Int): Cart

    suspend fun updateQuantity(itemId: String, quantity: Int): Cart

    suspend fun removeItem(itemId: String): Cart

    suspend fun removeInvalid(): Cart
}

class HttpCartApi(private val http: ApiHttp) : CartApi {
    override suspend fun current(): Cart = withContext(Dispatchers.IO) {
        CartJson.parse(http.getJson(CartQuery.CART_PATH))
    }

    override suspend fun addItem(skuId: String, quantity: Int): Cart = withContext(Dispatchers.IO) {
        CartJson.parse(http.postJson(CartQuery.ITEMS_PATH, CartBody.add(skuId, quantity)))
    }

    override suspend fun updateQuantity(itemId: String, quantity: Int): Cart = withContext(Dispatchers.IO) {
        CartJson.parse(http.putJson(CartQuery.item(itemId), CartBody.quantity(quantity)))
    }

    override suspend fun removeItem(itemId: String): Cart = withContext(Dispatchers.IO) {
        CartJson.parse(http.deleteJson(CartQuery.item(itemId)))
    }

    override suspend fun removeInvalid(): Cart = withContext(Dispatchers.IO) {
        CartJson.parse(http.deleteJson(CartQuery.INVALID_PATH))
    }
}

object CartQuery {
    const val CART_PATH = "/v1/cart"
    const val ITEMS_PATH = "/v1/cart/items"
    const val INVALID_PATH = "/v1/cart/invalid"

    fun item(id: String): String = "$ITEMS_PATH/${StoreQuery.encode(id)}"
}

object CartBody {
    fun add(skuId: String, quantity: Int): String = buildJsonObject {
        put("skuId", skuId)
        put("quantity", quantity)
    }.toString()

    fun quantity(quantity: Int): String = buildJsonObject {
        put("quantity", quantity)
    }.toString()
}

object CartJson {
    fun parse(text: String): Cart {
        val root = HttpJson.parseObject(text)
        val items = HttpJson.array(root, "items").map { element -> parseItem(element.jsonObject) }
        val summary = HttpJson.objectOrNull(root, "summary")?.let { obj -> parseSummary(obj) }
            ?: CartSummary(items.size, 0, 0, 0)
        return Cart(items, summary)
    }

    private fun parseItem(obj: JsonObject): CartItem = CartItem(
        id = HttpJson.string(obj, "id") ?: "",
        skuId = HttpJson.string(obj, "skuId") ?: "",
        productId = HttpJson.string(obj, "productId") ?: "",
        productTitle = HttpJson.string(obj, "productTitle") ?: "",
        spec = HttpJson.string(obj, "spec") ?: "",
        priceCents = HttpJson.int(obj, "priceCents") ?: 0,
        quantity = HttpJson.int(obj, "quantity") ?: 0,
        stock = HttpJson.int(obj, "stock") ?: 0,
        valid = (obj["valid"] as? JsonPrimitive)?.booleanOrNull ?: true,
        invalidReason = HttpJson.string(obj, "invalidReason"),
    )

    private fun parseSummary(obj: JsonObject): CartSummary = CartSummary(
        itemCount = HttpJson.int(obj, "itemCount") ?: 0,
        totalQuantity = HttpJson.int(obj, "totalQuantity") ?: 0,
        totalAmountCents = HttpJson.int(obj, "totalAmountCents") ?: 0,
        invalidCount = HttpJson.int(obj, "invalidCount") ?: 0,
    )
}
