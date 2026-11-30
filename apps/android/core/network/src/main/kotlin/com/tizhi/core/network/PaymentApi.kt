package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** 支付单：金额取自订单，客户端不可指定（S1） */
data class Payment(
    val id: String,
    val paymentNo: String,
    val orderId: String,
    val orderNo: String,
    val channel: String,
    val tradeType: String,
    val amountCents: Int,
    val status: String,
    val providerTradeNo: String?,
    val failReason: String?,
    val createdAt: String,
    val paidAt: String?,
)

/**
 * 支付（T3.5 接口）：demo 只走 mock 通道；成功后订单由服务端推进为已支付。
 * `mockResult` 仅对 mock 通道可用，真实通道接入后由回调驱动（T3.6）。
 */
interface PaymentApi {
    suspend fun create(orderId: String): Payment

    suspend fun detail(id: String): Payment

    suspend fun mockResult(id: String, success: Boolean, reason: String? = null): Payment
}

class HttpPaymentApi(private val http: ApiHttp) : PaymentApi {
    override suspend fun create(orderId: String): Payment = withContext(Dispatchers.IO) {
        PaymentJson.parse(http.postJson(PaymentQuery.PAYMENTS_PATH, PaymentBody.create(orderId)))
    }

    override suspend fun detail(id: String): Payment = withContext(Dispatchers.IO) {
        PaymentJson.parse(http.getJson(PaymentQuery.payment(id)))
    }

    override suspend fun mockResult(id: String, success: Boolean, reason: String?): Payment =
        withContext(Dispatchers.IO) {
            PaymentJson.parse(
                http.postJson(PaymentQuery.mockResult(id), PaymentBody.mockResult(success, reason)),
            )
        }
}

object PaymentQuery {
    const val PAYMENTS_PATH = "/v1/payments"

    fun payment(id: String): String = "$PAYMENTS_PATH/${StoreQuery.encode(id)}"

    fun mockResult(id: String): String = "${payment(id)}/mock-result"
}

object PaymentBody {
    /** 只传 orderId 与交易类型；金额字段一概不传（S1） */
    fun create(orderId: String, tradeType: String = "APP"): String = buildJsonObject {
        put("orderId", orderId)
        put("tradeType", tradeType)
    }.toString()

    fun mockResult(success: Boolean, reason: String?): String = buildJsonObject {
        put("result", if (success) "success" else "fail")
        reason?.takeIf { value -> value.isNotBlank() }?.let { value -> put("reason", value) }
    }.toString()
}

object PaymentJson {
    fun parse(text: String): Payment {
        val obj = HttpJson.parseObject(text)
        return Payment(
            id = HttpJson.string(obj, "id") ?: "",
            paymentNo = HttpJson.string(obj, "paymentNo") ?: "",
            orderId = HttpJson.string(obj, "orderId") ?: "",
            orderNo = HttpJson.string(obj, "orderNo") ?: "",
            channel = HttpJson.string(obj, "channel") ?: "",
            tradeType = HttpJson.string(obj, "tradeType") ?: "",
            amountCents = HttpJson.int(obj, "amountCents") ?: 0,
            status = HttpJson.string(obj, "status") ?: "",
            providerTradeNo = HttpJson.string(obj, "providerTradeNo"),
            failReason = HttpJson.string(obj, "failReason"),
            createdAt = HttpJson.string(obj, "createdAt") ?: "",
            paidAt = HttpJson.string(obj, "paidAt"),
        )
    }
}
