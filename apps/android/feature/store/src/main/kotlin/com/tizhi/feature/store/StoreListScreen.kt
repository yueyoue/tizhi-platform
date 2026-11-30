package com.tizhi.feature.store

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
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
import com.tizhi.core.network.StorePage
import com.tizhi.core.network.StoreProductSummary
import com.tizhi.core.network.StorefrontApi
import kotlinx.coroutines.launch

private const val PAGE_SIZE = 20

/**
 * 商城列表（D3）：走真实前台接口 `GET /v1/products`（服务端只返回上架且有启用 SKU 的商品）。
 *
 * 价格只展示服务端给出的区间（分），客户端不做金额运算；图片暂用文字占位，
 * 图片加载在 D6 统一接入（当前仅 imageUrl 字段透传）。
 */
@Composable
fun StoreListScreen(api: StorefrontApi, onOpenProduct: (String) -> Unit) {
    var page by remember { mutableStateOf<StorePage?>(null) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    suspend fun load(reset: Boolean) {
        if (loading) return
        loading = true
        error = null
        val offset = if (reset) 0 else page?.items?.size ?: 0
        runCatching { api.products(limit = PAGE_SIZE, offset = offset) }
            .onSuccess { loaded ->
                val kept = if (reset) emptyList() else page?.items.orEmpty()
                page = StorePage(kept + loaded.items, loaded.total)
            }
            .onFailure { failure -> error = failure.message ?: "商品加载失败" }
        loading = false
    }

    LaunchedEffect(api) { load(true) }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "商城", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "在售商品 · 展示价为含税价（演示数据）",
            style = MaterialTheme.typography.bodySmall,
        )
        Spacer(modifier = Modifier.height(12.dp))
        StoreContent(
            page = page,
            error = error,
            loading = loading,
            onRetry = { scope.launch { load(true) } },
            onLoadMore = { scope.launch { load(false) } },
            onOpenProduct = onOpenProduct,
            modifier = Modifier.weight(1f),
        )
    }
}

@Composable
private fun StoreContent(
    page: StorePage?,
    error: String?,
    loading: Boolean,
    onRetry: () -> Unit,
    onLoadMore: () -> Unit,
    onOpenProduct: (String) -> Unit,
    modifier: Modifier,
) {
    when {
        page == null && error != null -> RetryBlock(message = error, onRetry = onRetry)

        page == null -> Text(text = "商品加载中…", style = MaterialTheme.typography.bodyMedium)

        page.items.isEmpty() -> Text(text = "暂无在售商品", style = MaterialTheme.typography.bodyMedium)

        else -> Column(modifier = modifier) {
            LazyColumn(modifier = Modifier.weight(1f)) {
                items(page.items, key = { item -> item.id }) { item ->
                    ProductCard(item = item, onClick = { onOpenProduct(item.id) })
                }
                item {
                    if (page.items.size < page.total) {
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
private fun ProductCard(item: StoreProductSummary, onClick: () -> Unit) {
    Card(modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp).clickable(onClick = onClick)) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(56.dp)
                        .background(MaterialTheme.colorScheme.secondaryContainer, RoundedCornerShape(8.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = item.title.take(1),
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSecondaryContainer,
                    )
                }
                Spacer(modifier = Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = item.title,
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 2,
                    )
                    item.sellingPoint?.let { point ->
                        Text(text = point, style = MaterialTheme.typography.bodySmall, maxLines = 2)
                    }
                }
            }
            Spacer(modifier = Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = formatPriceRange(item),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
                Spacer(modifier = Modifier.weight(1f))
                Text(text = item.categoryName ?: "未分类", style = MaterialTheme.typography.bodySmall)
            }
            if (item.tags.isNotEmpty()) {
                Text(
                    text = item.tags.joinToString(" · ") { tag -> tag.name },
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }
    }
}

@Composable
private fun RetryBlock(message: String, onRetry: () -> Unit) {
    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 24.dp)) {
        Text(
            text = message,
            color = MaterialTheme.colorScheme.error,
            style = MaterialTheme.typography.bodyMedium,
        )
        Spacer(modifier = Modifier.height(8.dp))
        OutlinedButton(onClick = onRetry) { Text(text = "重新加载") }
    }
}

internal fun formatPrice(cents: Int): String {
    val yuan = cents / 100
    val fen = cents % 100
    return if (fen == 0) "¥$yuan" else "¥$yuan.${fen.toString().padStart(2, '0')}"
}

private fun formatPriceRange(item: StoreProductSummary): String =
    if (item.minPriceCents == item.maxPriceCents) {
        formatPrice(item.minPriceCents)
    } else {
        "${formatPrice(item.minPriceCents)} 起"
    }
