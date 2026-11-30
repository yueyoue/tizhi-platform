package com.tizhi.feature.checkout

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.Cart
import com.tizhi.core.network.CartApi
import com.tizhi.core.network.CartItem
import kotlinx.coroutines.launch

/**
 * 购物车（D4）：`/v1/cart*`。每次写操作都用服务端返回的整车覆盖本地状态，
 * 金额只展示 `summary.totalAmountCents`（S1），失效条目单独标记并支持一键清理。
 */
@Composable
fun CartScreen(api: CartApi, onCheckout: () -> Unit) {
    var cart by remember { mutableStateOf<Cart?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    suspend fun run(operation: suspend () -> Cart) {
        busy = true
        error = null
        runCatching { operation() }
            .onSuccess { loaded -> cart = loaded }
            .onFailure { failure -> error = failure.message ?: "购物车操作失败" }
        busy = false
    }

    LaunchedEffect(api) { run { api.current() } }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "购物车", style = MaterialTheme.typography.headlineSmall)
        Text(text = "金额由服务端计算，客户端只展示", style = MaterialTheme.typography.bodySmall)
        Spacer(modifier = Modifier.height(12.dp))
        CartContent(
            cart = cart,
            error = error,
            busy = busy,
            onRetry = { scope.launch { run { api.current() } } },
            onDecrease = { item -> scope.launch { run { api.updateQuantity(item.id, item.quantity - 1) } } },
            onIncrease = { item -> scope.launch { run { api.updateQuantity(item.id, item.quantity + 1) } } },
            onRemove = { item -> scope.launch { run { api.removeItem(item.id) } } },
            onClearInvalid = { scope.launch { run { api.removeInvalid() } } },
            onCheckout = onCheckout,
        )
    }
}

@Composable
private fun CartContent(
    cart: Cart?,
    error: String?,
    busy: Boolean,
    onRetry: () -> Unit,
    onDecrease: (CartItem) -> Unit,
    onIncrease: (CartItem) -> Unit,
    onRemove: (CartItem) -> Unit,
    onClearInvalid: () -> Unit,
    onCheckout: () -> Unit,
) {
    when {
        cart == null && error != null -> Column {
            Text(
                text = error,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodyMedium,
            )
            OutlinedButton(onClick = onRetry, enabled = !busy) { Text(text = "重新加载") }
        }

        cart == null -> Text(text = "加载中…", style = MaterialTheme.typography.bodyMedium)

        cart.items.isEmpty() -> Text(
            text = "购物车是空的，去商城逛逛",
            style = MaterialTheme.typography.bodyMedium,
        )

        else -> Column(modifier = Modifier.fillMaxWidth()) {
            if (cart.summary.invalidCount > 0) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = "有 ${cart.summary.invalidCount} 件商品已失效，清理后才能结算",
                        color = MaterialTheme.colorScheme.error,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.weight(1f),
                    )
                    TextButton(onClick = onClearInvalid, enabled = !busy) { Text(text = "清理失效") }
                }
            }
            LazyColumn(modifier = Modifier.weight(1f)) {
                items(cart.items, key = { item -> item.id }) { item ->
                    CartItemRow(
                        item = item,
                        busy = busy,
                        onDecrease = onDecrease,
                        onIncrease = onIncrease,
                        onRemove = onRemove,
                    )
                }
            }
            error?.let { message ->
                Text(
                    text = message,
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = "合计 ${formatPrice(cart.summary.totalAmountCents)}",
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.weight(1f),
                )
                Button(
                    onClick = onCheckout,
                    enabled = !busy && cart.summary.invalidCount == 0 && cart.summary.totalQuantity > 0,
                ) {
                    Text(text = "去结算")
                }
            }
        }
    }
}

@Composable
private fun CartItemRow(
    item: CartItem,
    busy: Boolean,
    onDecrease: (CartItem) -> Unit,
    onIncrease: (CartItem) -> Unit,
    onRemove: (CartItem) -> Unit,
) {
    Card(modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
        Column(modifier = Modifier.padding(12.dp)) {
            Text(text = item.productTitle, style = MaterialTheme.typography.titleMedium, maxLines = 2)
            Text(text = item.spec, style = MaterialTheme.typography.bodySmall)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = formatPrice(item.priceCents),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.weight(1f))
                TextButton(onClick = { onDecrease(item) }, enabled = !busy && item.quantity > 1) {
                    Text(text = "－")
                }
                Text(text = "${item.quantity}", style = MaterialTheme.typography.bodyMedium)
                TextButton(onClick = { onIncrease(item) }, enabled = !busy && item.quantity < 99) {
                    Text(text = "＋")
                }
            }
            if (!item.valid) {
                Text(
                    text = "不可结算：${invalidReasonLabel(item.invalidReason)}",
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            Row {
                TextButton(onClick = { onRemove(item) }, enabled = !busy) { Text(text = "删除") }
            }
        }
    }
}
