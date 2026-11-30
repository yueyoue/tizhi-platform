package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put

data class OrderLine(val skuId: String, val quantity: Int)

data class OrderPreviewItem(
    val skuId: String,
    val productTitle: String,
    val spec: String,
    val unitPriceCents: Int,
    val quantity: Int,
    val subtotalCents: Int,
)

data class OrderPreview(
    val seller: String,
    val items: List<OrderPreviewItem>,
    val totalAmountCents: Int,
)

data class OrderItem(
    val productTitle: String,
    val spec: String,
    val unitPriceCents: Int,
    val quantity: Int,
    val subtotalCents: Int,
)

data class Order(
    val id: String,
    val orderNo: String,
    val status: String,
    val totalAmountCents: Int,
    val refundedAmountCents: Int,
    val receiverName: String,
    val receiverPhone: String,
    val receiverAddress: String,
    val remark: String?,
    val items: List<OrderItem>,
    val createdAt: String,
    val paidAt: String?,
    val shippedAt: String?,
    val completedAt: String?,
    val cancelledAt: String?,
)

data class OrderPage(val items: List<Order>, val total: Int)

/**
 * 下单请求：不包含任何金额字段（S1）。`idempotencyKey` 由客户端生成，重复提交返回同一订单（S3）。
 * `lines` 为空时服务端取整车。
 */
data class CreateOrderRequest(
    val receiverName: String,
    val receiverPhone: String,
    val receiverAddress: String,
    val remark: String? = null,
    val idempotencyKey: String? = null,
    val lines: List<OrderLine>? = null,
)

/** 订单（T3.4 接口）：预览/下单/列表/详情/取消/确认收货 */
interface OrderApi {
    suspend fun preview(lines: List<OrderLine>? = null): OrderPreview

    suspend fun create(request: CreateOrderRequest): Order

    suspend fun orders(status: String? = null, limit: Int = 20, offset: Int = 0): OrderPage

    suspend fun order(id: String): Order

    suspend fun cancel(id: String): Order

    suspend fun confirm(id: String): Order
}

class HttpOrderApi(private val http: ApiHttp) : OrderApi {
    override suspend fun preview(lines: List<OrderLine>?): OrderPreview = withContext(Dispatchers.IO) {
        OrderJson.parsePreview(http.postJson(OrderQuery.PREVIEW_PATH, OrderBody.preview(lines)))
    }

    override suspend fun create(request: CreateOrderRequest): Order = withContext(Dispatchers.IO) {
        OrderJson.parseOrder(http.postJson(OrderQuery.ORDERS_PATH, OrderBody.create(request)))
    }

    override suspend fun orders(status: String?, limit: Int, offset: Int): OrderPage =
        withContext(Dispatchers.IO) {
            OrderJson.parsePage(http.getJson(OrderQuery.list(status, limit, offset)))
        }

    override suspend fun order(id: String): Order = withContext(Dispatchers.IO) {
        OrderJson.parseOrder(http.getJson(OrderQuery.order(id)))
    }

    override suspend fun cancel(id: String): Order = withContext(Dispatchers.IO) {
        OrderJson.parseOrder(http.postJson(OrderQuery.cancel(id), "{}"))
    }

    override suspend fun confirm(id: String): Order = withContext(Dispatchers.IO) {
        OrderJson.parseOrder(http.postJson(OrderQuery.confirm(id), "{}"))
    }
}

object OrderQuery {
    const val PREVIEW_PATH = "/v1/orders/preview"
    const val ORDERS_PATH = "/v1/orders"

    fun list(status: String?, limit: Int, offset: Int): String {
        val parts = mutableListOf<String>()
        status?.takeIf { value -> value.isNotBlank() }?.let { value ->
            parts.add("status=${StoreQuery.encode(value)}")
        }
        parts.add("limit=$limit")
        parts.add("offset=$offset")
        return "$ORDERS_PATH?" + parts.joinToString("&")
    }

    fun order(id: String): String = "$ORDERS_PATH/${StoreQuery.encode(id)}"

    fun cancel(id: String): String = "${order(id)}/cancel"

    fun confirm(id: String): String = "${order(id)}/confirm"
}

object OrderBody {
    fun preview(lines: List<OrderLine>?): String = buildJsonObject {
        if (!lines.isNullOrEmpty()) {
            put("items", linesJson(lines))
        }
    }.toString()

    fun create(request: CreateOrderRequest): String = buildJsonObject {
        if (!request.lines.isNullOrEmpty()) {
            put("items", linesJson(request.lines))
        }
        put("receiverName", request.receiverName)
        put("receiverPhone", request.receiverPhone)
        put("receiverAddress", request.receiverAddress)
        request.remark?.takeIf { value -> value.isNotBlank() }?.let { value -> put("remark", value) }
        request.idempotencyKey?.takeIf { value -> value.isNotBlank() }?.let { value ->
            put("idempotencyKey", value)
        }
    }.toString()

    private fun linesJson(lines: List<OrderLine>) = buildJsonArray {
        lines.forEach { line ->
            add(
                buildJsonObject {
                    put("skuId", line.skuId)
                    put("quantity", line.quantity)
                },
            )
        }
    }
}

object OrderJson {
    fun parsePreview(text: String): OrderPreview {
        val root = HttpJson.parseObject(text)
        val items = HttpJson.array(root, "items").map { element ->
            val obj = element.jsonObject
            OrderPreviewItem(
                skuId = HttpJson.string(obj, "skuId") ?: "",
                productTitle = HttpJson.string(obj, "productTitle") ?: "",
                spec = HttpJson.string(obj, "spec") ?: "",
                unitPriceCents = HttpJson.int(obj, "unitPriceCents") ?: 0,
                quantity = HttpJson.int(obj, "quantity") ?: 0,
                subtotalCents = HttpJson.int(obj, "subtotalCents") ?: 0,
            )
        }
        return OrderPreview(
            seller = HttpJson.string(root, "seller") ?: "",
            items = items,
            totalAmountCents = HttpJson.int(root, "totalAmountCents") ?: 0,
        )
    }

    fun parseOrder(text: String): Order = parseOrderObject(HttpJson.parseObject(text))

    fun parsePage(text: String): OrderPage {
        val root = HttpJson.parseObject(text)
        val items = HttpJson.array(root, "items").map { element -> parseOrderObject(element.jsonObject) }
        return OrderPage(items, HttpJson.int(root, "total") ?: items.size)
    }

    private fun parseOrderObject(obj: JsonObject): Order = Order(
        id = HttpJson.text(obj, "id"),
        orderNo = HttpJson.text(obj, "orderNo"),
        status = HttpJson.text(obj, "status"),
        totalAmountCents = HttpJson.number(obj, "totalAmountCents"),
        refundedAmountCents = HttpJson.number(obj, "refundedAmountCents"),
        receiverName = HttpJson.text(obj, "receiverName"),
        receiverPhone = HttpJson.text(obj, "receiverPhone"),
        receiverAddress = HttpJson.text(obj, "receiverAddress"),
        remark = HttpJson.string(obj, "remark"),
        items = parseItems(obj),
        createdAt = HttpJson.text(obj, "createdAt"),
        paidAt = HttpJson.string(obj, "paidAt"),
        shippedAt = HttpJson.string(obj, "shippedAt"),
        completedAt = HttpJson.string(obj, "completedAt"),
        cancelledAt = HttpJson.string(obj, "cancelledAt"),
    )

    private fun parseItems(obj: JsonObject): List<OrderItem> =
        HttpJson.array(obj, "items").map { element ->
            val item = element.jsonObject
            OrderItem(
                productTitle = HttpJson.text(item, "productTitle"),
                spec = HttpJson.text(item, "spec"),
                unitPriceCents = HttpJson.number(item, "unitPriceCents"),
                quantity = HttpJson.number(item, "quantity"),
                subtotalCents = HttpJson.number(item, "subtotalCents"),
            )
        }
}
