package com.tizhi.feature.checkout

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.PaymentApi
import kotlinx.coroutines.launch

/**
 * 支付结果（D4）：演示环境只有 Mock 通道，`POST /v1/payments/:id/mock-result` 注入成功/失败，
 * 成功后服务端把订单推进为已支付。失败后「重新支付」会新建一笔支付单（同一订单可重试）。
 */
@Composable
fun PaymentScreen(
    paymentApi: PaymentApi,
    orderId: String,
    initialPaymentId: String,
    amountCents: Int,
    onFinish: () -> Unit,
    onViewOrder: () -> Unit,
) {
    var paymentId by remember { mutableStateOf(initialPaymentId) }
    var status by remember { mutableStateOf("pending") }
    var failReason by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    suspend fun mock(success: Boolean) {
        busy = true
        error = null
        val reason = if (success) null else "演示：用户取消支付"
        runCatching { paymentApi.mockResult(paymentId, success, reason) }
            .onSuccess { loaded ->
                status = loaded.status
                failReason = loaded.failReason
            }
            .onFailure { failure -> error = failure.message ?: "支付操作失败" }
        busy = false
    }

    suspend fun startNewPayment() {
        busy = true
        error = null
        runCatching { paymentApi.create(orderId) }
            .onSuccess { created ->
                paymentId = created.id
                status = created.status
                failReason = null
            }
            .onFailure { failure -> error = failure.message ?: "重新发起支付失败" }
        busy = false
    }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "支付", style = MaterialTheme.typography.headlineSmall)
        Text(text = "订单金额 ${formatPrice(amountCents)}", style = MaterialTheme.typography.titleMedium)
        Spacer(modifier = Modifier.height(12.dp))

        when (status) {
            "succeeded" -> SucceededBlock(onFinish = onFinish, onViewOrder = onViewOrder)

            "failed" -> FailedBlock(
                failReason = failReason,
                busy = busy,
                onRetry = { scope.launch { startNewPayment() } },
                onFinish = onFinish,
            )

            else -> PendingBlock(
                busy = busy,
                onSuccess = { scope.launch { mock(true) } },
                onFail = { scope.launch { mock(false) } },
                onFinish = onFinish,
            )
        }

        error?.let { message ->
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = message,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}

@Composable
private fun SucceededBlock(onFinish: () -> Unit, onViewOrder: () -> Unit) {
    Text(
        text = "支付成功",
        style = MaterialTheme.typography.titleMedium,
        color = MaterialTheme.colorScheme.primary,
    )
    Text(text = "订单已支付，可查看物流与售后入口", style = MaterialTheme.typography.bodySmall)
    Spacer(modifier = Modifier.height(12.dp))
    Button(onClick = onViewOrder, modifier = Modifier.fillMaxWidth()) { Text(text = "查看订单") }
    TextButton(onClick = onFinish) { Text(text = "返回商城") }
}

@Composable
private fun FailedBlock(
    failReason: String?,
    busy: Boolean,
    onRetry: () -> Unit,
    onFinish: () -> Unit,
) {
    Text(
        text = "支付失败",
        style = MaterialTheme.typography.titleMedium,
        color = MaterialTheme.colorScheme.error,
    )
    failReason?.let { reason ->
        Text(text = reason, style = MaterialTheme.typography.bodySmall)
    }
    Text(text = "订单仍为待支付，可重新支付或稍后取消", style = MaterialTheme.typography.bodySmall)
    Spacer(modifier = Modifier.height(12.dp))
    Button(onClick = onRetry, enabled = !busy, modifier = Modifier.fillMaxWidth()) {
        Text(text = "重新支付")
    }
    TextButton(onClick = onFinish) { Text(text = "返回商城") }
}

@Composable
private fun PendingBlock(
    busy: Boolean,
    onSuccess: () -> Unit,
    onFail: () -> Unit,
    onFinish: () -> Unit,
) {
    Text(text = "待支付（演示环境为 Mock 通道）", style = MaterialTheme.typography.bodySmall)
    Spacer(modifier = Modifier.height(12.dp))
    Row(modifier = Modifier.fillMaxWidth()) {
        Button(onClick = onSuccess, enabled = !busy, modifier = Modifier.weight(1f)) {
            Text(text = "模拟支付成功")
        }
        Spacer(modifier = Modifier.width(8.dp))
        OutlinedButton(onClick = onFail, enabled = !busy, modifier = Modifier.weight(1f)) {
            Text(text = "模拟支付失败")
        }
    }
    Spacer(modifier = Modifier.height(8.dp))
    TextButton(onClick = onFinish) { Text(text = "稍后支付") }
}
