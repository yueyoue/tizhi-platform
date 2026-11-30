package com.tizhi.feature.checkout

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
import androidx.compose.material3.OutlinedTextField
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
import com.tizhi.core.network.CreateOrderRequest
import com.tizhi.core.network.OrderApi
import com.tizhi.core.network.OrderPreview
import com.tizhi.core.network.PaymentApi
import kotlinx.coroutines.launch
import java.util.UUID

/**
 * 结算（D4）：`POST /v1/orders/preview` 取服务端金额 → 手填收货信息 → `POST /v1/orders` 下单
 * → `POST /v1/payments` 发起 Mock 支付。
 *
 * 幂等键在进入页面时生成一次并在本页内固定，重复点按不会重复下单（S3）；
 * 请求体不含任何金额字段（S1）。车内若有失效条目，服务端返回 409，这里原样展示原因。
 */
@Composable
fun CheckoutScreen(
    orderApi: OrderApi,
    paymentApi: PaymentApi,
    onPaid: (orderId: String, paymentId: String, amountCents: Int) -> Unit,
    onBack: () -> Unit,
) {
    var preview by remember { mutableStateOf<OrderPreview?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var submitting by remember { mutableStateOf(false) }
    var receiverName by remember { mutableStateOf("演示用户") }
    var receiverPhone by remember { mutableStateOf("13900000000") }
    var receiverAddress by remember { mutableStateOf("浙江省杭州市西湖区文三路 100 号 1 幢 101 室") }
    var remark by remember { mutableStateOf("") }
    val idempotencyKey = remember { UUID.randomUUID().toString() }
    val scope = rememberCoroutineScope()

    suspend fun loadPreview() {
        error = null
        runCatching { orderApi.preview() }
            .onSuccess { loaded -> preview = loaded }
            .onFailure { failure -> error = failure.message ?: "结算预览失败" }
    }

    suspend fun submit() {
        submitting = true
        error = null
        runCatching {
            val order = orderApi.create(
                CreateOrderRequest(
                    receiverName = receiverName.trim(),
                    receiverPhone = receiverPhone.trim(),
                    receiverAddress = receiverAddress.trim(),
                    remark = remark.trim().ifBlank { null },
                    idempotencyKey = idempotencyKey,
                ),
            )
            order to paymentApi.create(order.id)
        }.onSuccess { pair ->
            onPaid(pair.first.id, pair.second.id, pair.second.amountCents)
        }.onFailure { failure ->
            error = failure.message ?: "下单失败"
        }
        submitting = false
    }

    LaunchedEffect(orderApi) { loadPreview() }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        TextButton(onClick = onBack) { Text(text = "← 返回购物车") }
        Text(text = "确认订单", style = MaterialTheme.typography.headlineSmall)
        Spacer(modifier = Modifier.height(8.dp))
        PreviewBlock(preview = preview, error = error)

        Spacer(modifier = Modifier.height(16.dp))
        Text(text = "收货信息", style = MaterialTheme.typography.titleMedium)
        OutlinedTextField(
            value = receiverName,
            onValueChange = { value -> receiverName = value },
            label = { Text(text = "收货人") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = receiverPhone,
            onValueChange = { value -> receiverPhone = value },
            label = { Text(text = "手机号") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = receiverAddress,
            onValueChange = { value -> receiverAddress = value },
            label = { Text(text = "收货地址") },
            minLines = 2,
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = remark,
            onValueChange = { value -> remark = value },
            label = { Text(text = "备注（可选）") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )

        Spacer(modifier = Modifier.height(12.dp))
        Button(
            onClick = { scope.launch { submit() } },
            enabled = preview != null && !submitting,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(text = if (submitting) "提交中…" else "提交订单并支付")
        }
        TextButton(onClick = { scope.launch { loadPreview() } }, enabled = !submitting) {
            Text(text = "刷新金额")
        }
    }
}

@Composable
private fun PreviewBlock(preview: OrderPreview?, error: String?) {
    when {
        preview == null && error != null -> Text(
            text = error,
            color = MaterialTheme.colorScheme.error,
            style = MaterialTheme.typography.bodyMedium,
        )

        preview == null -> Text(text = "明细加载中…", style = MaterialTheme.typography.bodyMedium)

        else -> Column {
            Text(text = "卖家：${preview.seller}", style = MaterialTheme.typography.bodySmall)
            preview.items.forEach { line ->
                Text(
                    text = "${line.productTitle} ${line.spec} × ${line.quantity}",
                    style = MaterialTheme.typography.bodyMedium,
                )
                Text(
                    text = formatPrice(line.subtotalCents),
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "合计 ${formatPrice(preview.totalAmountCents)}",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.primary,
            )
        }
    }
}
