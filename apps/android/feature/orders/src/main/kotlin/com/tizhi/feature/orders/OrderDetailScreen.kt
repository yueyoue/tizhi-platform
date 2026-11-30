package com.tizhi.feature.orders

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.ApiException
import com.tizhi.core.network.Logistics
import com.tizhi.core.network.LogisticsApi
import com.tizhi.core.network.LogisticsEvent
import com.tizhi.core.network.Order
import com.tizhi.core.network.OrderApi
import com.tizhi.core.network.PaymentApi
import com.tizhi.core.network.Shipment
import kotlinx.coroutines.launch

/**
 * 订单详情（D5）：`GET /v1/orders/:id` + `GET /v1/orders/:id/logistics`。
 *
 * 动作严格按服务端状态给：待支付可支付/取消，已发货可确认收货；成功后以服务端返回的新订单为准刷新。
 * 物流未发货返回 404，这里落成「商家还未发货 / 暂无物流信息」的提示，不当作错误。
 */
@Composable
fun OrderDetailScreen(
    orderApi: OrderApi,
    paymentApi: PaymentApi,
    logisticsApi: LogisticsApi,
    orderId: String,
    onBack: () -> Unit,
    onPay: (orderId: String, paymentId: String, amountCents: Int) -> Unit,
) {
    var order by remember { mutableStateOf<Order?>(null) }
    var logistics by remember { mutableStateOf<Logistics?>(null) }
    var logisticsHint by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    suspend fun loadLogistics(loaded: Order) {
        if (loaded.status != "shipped" && loaded.status != "completed") {
            logisticsHint = if (loaded.status == "paid") "商家还未发货" else null
            return
        }
        runCatching { logisticsApi.logistics(loaded.id) }
            .onSuccess { view ->
                logistics = view
                logisticsHint = null
            }
            .onFailure { failure ->
                logisticsHint = if (failure is ApiException && failure.status == 404) {
                    "暂无物流信息"
                } else {
                    failure.message ?: "物流加载失败"
                }
            }
    }

    suspend fun loadOrder() {
        error = null
        runCatching { orderApi.order(orderId) }
            .onSuccess { loaded ->
                order = loaded
                loadLogistics(loaded)
            }
            .onFailure { failure -> error = failure.message ?: "订单加载失败" }
    }

    suspend fun cancelOrder() {
        busy = true
        error = null
        runCatching { orderApi.cancel(orderId) }
            .onSuccess { loaded -> order = loaded }
            .onFailure { failure -> error = failure.message ?: "取消失败" }
        busy = false
    }

    suspend fun confirmOrder() {
        busy = true
        error = null
        runCatching { orderApi.confirm(orderId) }
            .onSuccess { loaded -> order = loaded }
            .onFailure { failure -> error = failure.message ?: "确认收货失败" }
        busy = false
    }

    suspend fun payNow() {
        busy = true
        error = null
        runCatching { paymentApi.create(orderId) }
            .onSuccess { payment -> onPay(orderId, payment.id, payment.amountCents) }
            .onFailure { failure -> error = failure.message ?: "发起支付失败" }
        busy = false
    }

    LaunchedEffect(orderApi, orderId) { loadOrder() }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        TextButton(onClick = onBack) { Text(text = "← 返回订单列表") }

        val snapshot = order
        when {
            snapshot == null && error != null -> Text(
                text = error,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodyMedium,
            )

            snapshot == null -> Text(text = "订单加载中…", style = MaterialTheme.typography.bodyMedium)

            else -> OrderDetailBody(
                order = snapshot,
                logistics = logistics,
                logisticsHint = logisticsHint,
                busy = busy,
                onPay = { scope.launch { payNow() } },
                onCancel = { scope.launch { cancelOrder() } },
                onConfirm = { scope.launch { confirmOrder() } },
            )
        }

        error?.let { message ->
            if (snapshot != null) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = message,
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }
    }
}

@Composable
private fun OrderDetailBody(
    order: Order,
    logistics: Logistics?,
    logisticsHint: String?,
    busy: Boolean,
    onPay: () -> Unit,
    onCancel: () -> Unit,
    onConfirm: () -> Unit,
) {
    Text(text = "订单详情", style = MaterialTheme.typography.headlineSmall)
    Text(text = "状态：${statusLabel(order.status)}", style = MaterialTheme.typography.titleMedium)
    Text(text = "订单号：${order.orderNo}", style = MaterialTheme.typography.bodySmall)
    Text(text = "下单时间：${shortDate(order.createdAt)}", style = MaterialTheme.typography.bodySmall)
    order.paidAt?.let { paidAt -> Text(text = "支付时间：${shortDate(paidAt)}", style = MaterialTheme.typography.bodySmall) }
    order.shippedAt?.let { shippedAt -> Text(text = "发货时间：${shortDate(shippedAt)}", style = MaterialTheme.typography.bodySmall) }

    Spacer(modifier = Modifier.height(12.dp))
    Text(text = "商品", style = MaterialTheme.typography.titleMedium)
    order.items.forEach { item ->
        Text(text = "${item.productTitle} ${item.spec} × ${item.quantity}", style = MaterialTheme.typography.bodyMedium)
        Text(text = formatPrice(item.subtotalCents), style = MaterialTheme.typography.bodySmall)
    }

    Spacer(modifier = Modifier.height(12.dp))
    Text(text = "收货信息", style = MaterialTheme.typography.titleMedium)
    Text(text = "${order.receiverName} ${order.receiverPhone}", style = MaterialTheme.typography.bodyMedium)
    Text(text = order.receiverAddress, style = MaterialTheme.typography.bodyMedium)
    order.remark?.let { remark -> Text(text = "备注：$remark", style = MaterialTheme.typography.bodySmall) }

    Spacer(modifier = Modifier.height(12.dp))
    Text(
        text = "订单金额 ${formatPrice(order.totalAmountCents)}",
        style = MaterialTheme.typography.titleMedium,
        color = MaterialTheme.colorScheme.primary,
    )
    if (order.refundedAmountCents > 0) {
        Text(
            text = "已退款 ${formatPrice(order.refundedAmountCents)}",
            style = MaterialTheme.typography.bodySmall,
        )
    }

    Spacer(modifier = Modifier.height(12.dp))
    ActionRow(
        status = order.status,
        busy = busy,
        onPay = onPay,
        onCancel = onCancel,
        onConfirm = onConfirm,
    )

    if (order.status != "pending_payment" && order.status != "cancelled") {
        Spacer(modifier = Modifier.height(12.dp))
        LogisticsBlock(shipment = logistics?.shipment, events = logistics?.events.orEmpty(), hint = logisticsHint)
    }
}

@Composable
private fun ActionRow(status: String, busy: Boolean, onPay: () -> Unit, onCancel: () -> Unit, onConfirm: () -> Unit) {
    when (status) {
        "pending_payment" -> {
            Button(onClick = onPay, enabled = !busy, modifier = Modifier.fillMaxWidth()) {
                Text(text = "去支付")
            }
            OutlinedButton(onClick = onCancel, enabled = !busy, modifier = Modifier.fillMaxWidth()) {
                Text(text = "取消订单")
            }
        }

        "shipped" -> Button(onClick = onConfirm, enabled = !busy, modifier = Modifier.fillMaxWidth()) {
            Text(text = "确认收货")
        }

        else -> Unit
    }
}

@Composable
private fun LogisticsBlock(shipment: Shipment?, events: List<LogisticsEvent>, hint: String?) {
    Text(text = "物流", style = MaterialTheme.typography.titleMedium)
    when {
        shipment == null && hint != null -> Text(text = hint, style = MaterialTheme.typography.bodySmall)

        shipment == null -> Text(text = "暂无物流信息", style = MaterialTheme.typography.bodySmall)

        else -> {
            Text(
                text = "${shipment.carrierName ?: shipment.carrier} · ${shipment.trackingNo}",
                style = MaterialTheme.typography.bodyMedium,
            )
            Text(
                text = "运单状态：${shipmentStatusLabel(shipment.status)}",
                style = MaterialTheme.typography.bodySmall,
            )
            events.forEach { event ->
                Text(
                    text = "${shortDate(event.at)} ${event.description}",
                    style = MaterialTheme.typography.bodySmall,
                )
                event.location?.let { location ->
                    Text(text = "　$location", style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}
