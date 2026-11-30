package com.tizhi.feature.orders

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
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
import com.tizhi.core.network.Order
import com.tizhi.core.network.OrderApi
import kotlinx.coroutines.launch

private const val PAGE_SIZE = 20

/**
 * 订单列表（D5）：`GET /v1/orders`，状态筛选 + 分页。状态文案与金额都取服务端字段，
 * 客户端不推断订单状态，也不重算金额（S1）。
 */
@Composable
fun OrderListScreen(api: OrderApi, onOpenOrder: (String) -> Unit) {
    var status by remember { mutableStateOf<String?>(null) }
    var orders by remember { mutableStateOf<List<Order>>(emptyList()) }
    var total by remember { mutableStateOf(0) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    suspend fun load(reset: Boolean) {
        if (loading) return
        loading = true
        error = null
        val offset = if (reset) 0 else orders.size
        runCatching { api.orders(status = status, limit = PAGE_SIZE, offset = offset) }
            .onSuccess { page ->
                orders = if (reset) page.items else orders + page.items
                total = page.total
            }
            .onFailure { failure -> error = failure.message ?: "订单加载失败" }
        loading = false
    }

    LaunchedEffect(status) { load(true) }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "我的订单", style = MaterialTheme.typography.headlineSmall)
        FilterRow(selected = status, onSelect = { value -> status = value })
        OrderListContent(
            orders = orders,
            total = total,
            loading = loading,
            error = error,
            onRetry = { scope.launch { load(true) } },
            onLoadMore = { scope.launch { load(false) } },
            onOpenOrder = onOpenOrder,
            modifier = Modifier.weight(1f),
        )
    }
}

@Composable
private fun FilterRow(selected: String?, onSelect: (String?) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .horizontalScroll(rememberScrollState())
            .padding(vertical = 8.dp),
    ) {
        ORDER_FILTERS.forEach { (value, label) ->
            FilterChip(
                selected = selected == value,
                onClick = { onSelect(value) },
                label = { Text(text = label) },
                modifier = Modifier.padding(end = 8.dp),
            )
        }
    }
}

@Composable
private fun OrderListContent(
    orders: List<Order>,
    total: Int,
    loading: Boolean,
    error: String?,
    onRetry: () -> Unit,
    onLoadMore: () -> Unit,
    onOpenOrder: (String) -> Unit,
    modifier: Modifier,
) {
    when {
        orders.isEmpty() && error != null -> Column(modifier = modifier) {
            Text(
                text = error,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodyMedium,
            )
            OutlinedButton(onClick = onRetry, enabled = !loading) { Text(text = "重新加载") }
        }

        orders.isEmpty() -> Text(text = "暂无订单", style = MaterialTheme.typography.bodyMedium)

        else -> Column(modifier = modifier) {
            LazyColumn(modifier = Modifier.weight(1f)) {
                items(orders, key = { order -> order.id }) { order ->
                    OrderCard(order = order, onClick = { onOpenOrder(order.id) })
                }
                item {
                    if (orders.size < total) {
                        OutlinedButton(
                            onClick = onLoadMore,
                            enabled = !loading,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(text = if (loading) "加载中…" else "加载更多")
                        }
                    }
                }
            }
            error?.let { message ->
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
private fun OrderCard(order: Order, onClick: () -> Unit) {
    Card(modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp).clickable(onClick = onClick)) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = order.orderNo,
                    style = MaterialTheme.typography.bodySmall,
                    modifier = Modifier.weight(1f),
                )
                Text(
                    text = statusLabel(order.status),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            Text(text = summary(order), style = MaterialTheme.typography.bodyMedium, maxLines = 2)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = shortDate(order.createdAt),
                    style = MaterialTheme.typography.bodySmall,
                    modifier = Modifier.weight(1f),
                )
                Text(text = formatPrice(order.totalAmountCents), style = MaterialTheme.typography.titleMedium)
            }
        }
    }
}

private fun summary(order: Order): String {
    val first = order.items.firstOrNull() ?: return "无商品明细"
    return if (order.items.size > 1) {
        "${first.productTitle} ${first.spec} 等 ${order.items.size} 件"
    } else {
        "${first.productTitle} ${first.spec}"
    }
}
