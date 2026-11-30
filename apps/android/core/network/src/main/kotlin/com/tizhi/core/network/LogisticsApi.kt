package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject

data class Shipment(
    val id: String,
    val shipmentNo: String,
    val carrier: String,
    val carrierName: String?,
    val trackingNo: String,
    val status: String,
    val shippedAt: String,
    val deliveredAt: String?,
)

data class LogisticsEvent(val at: String, val description: String, val location: String?)

data class Logistics(val shipment: Shipment, val status: String, val events: List<LogisticsEvent>)

/**
 * 物流（T3.7 接口）：仅本人订单可查，未发货返回 404（UI 走空态），他人订单 403 + 审计。
 * 承运商与事件均来自服务端 LogisticsProvider，客户端不做拼接或推断。
 */
interface LogisticsApi {
    suspend fun logistics(orderId: String): Logistics
}

class HttpLogisticsApi(private val http: ApiHttp) : LogisticsApi {
    override suspend fun logistics(orderId: String): Logistics = withContext(Dispatchers.IO) {
        LogisticsJson.parse(http.getJson(LogisticsQuery.logistics(orderId)))
    }
}

object LogisticsQuery {
    fun logistics(orderId: String): String = "/v1/orders/${StoreQuery.encode(orderId)}/logistics"
}

object LogisticsJson {
    fun parse(text: String): Logistics {
        val root = HttpJson.parseObject(text)
        val shipment = HttpJson.objectOrNull(root, "shipment")?.let { obj -> parseShipment(obj) }
            ?: error("物流响应缺少 shipment")
        val events = HttpJson.array(root, "events").map { element ->
            val obj = element.jsonObject
            LogisticsEvent(
                at = HttpJson.string(obj, "at") ?: "",
                description = HttpJson.string(obj, "description") ?: "",
                location = HttpJson.string(obj, "location"),
            )
        }
        return Logistics(
            shipment = shipment,
            status = HttpJson.string(root, "status") ?: shipment.status,
            events = events,
        )
    }

    private fun parseShipment(obj: JsonObject): Shipment = Shipment(
        id = HttpJson.string(obj, "id") ?: "",
        shipmentNo = HttpJson.string(obj, "shipmentNo") ?: "",
        carrier = HttpJson.string(obj, "carrier") ?: "",
        carrierName = HttpJson.string(obj, "carrierName"),
        trackingNo = HttpJson.string(obj, "trackingNo") ?: "",
        status = HttpJson.string(obj, "status") ?: "",
        shippedAt = HttpJson.string(obj, "shippedAt") ?: "",
        deliveredAt = HttpJson.string(obj, "deliveredAt"),
    )
}
