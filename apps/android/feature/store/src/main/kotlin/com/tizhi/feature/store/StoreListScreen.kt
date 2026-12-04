@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.tizhi.feature.store

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.StorePage
import com.tizhi.core.network.StoreProductSummary
import com.tizhi.core.network.StorefrontApi
import kotlinx.coroutines.launch

private const val PAGE_SIZE = 20

/**
 * 商城列表（D3 / UI v3）：真实前台接口 `GET /v1/products`，两列卡片布局。
 *
 * 价格只展示服务端区间（分），客户端不做金额运算；商品图未接入时用首字色块占位。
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

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 8.dp)) {
        Text(text = "养生商城", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "小雪温补 · 展示价为含税价（演示数据）",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(modifier = Modifier.height(10.dp))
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
            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                modifier = Modifier.fillMaxWidth().weight(1f),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item(span = { GridItemSpan(maxLineSpan) }) { StoreBanner() }
                items(page.items, key = { item -> item.id }) { item ->
                    ProductCard(item = item, onClick = { onOpenProduct(item.id) })
                }
                if (page.items.size < page.total) {
                    item(span = { GridItemSpan(maxLineSpan) }) {
                        OutlinedButton(
                            onClick = onLoadMore,
                            enabled = !loading,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp),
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
                    modifier = Modifier.padding(vertical = 6.dp),
                )
            }
        }
    }
}

@Composable
private fun StoreBanner() {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(96.dp)
            .background(
                brush = Brush.horizontalGradient(listOf(Color(0xFFD9F2E9), Color(0xFFF2FBF7))),
                shape = RoundedCornerShape(20.dp),
            )
            .padding(horizontal = 16.dp),
    ) {
        Column(modifier = Modifier.align(Alignment.CenterStart)) {
            Text(
                text = "小雪温补节",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.primary,
            )
            Text(
                text = "黄芪 · 铁棍山药 · 艾草足浴",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 2.dp),
            )
        }
        Box(
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .size(44.dp)
                .background(Color(0x33FFFFFF), RoundedCornerShape(14.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = "养",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.primary,
            )
        }
    }
}

@Composable
private fun ProductCard(item: StoreProductSummary, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 1.dp,
        modifier = Modifier.fillMaxWidth().height(238.dp),
    ) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(112.dp)
                    .background(MaterialTheme.colorScheme.primaryContainer),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = item.title.take(1),
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                )
            }
            Column(modifier = Modifier.fillMaxWidth().weight(1f).padding(10.dp)) {
                Text(
                    text = item.title,
                    style = MaterialTheme.typography.titleSmall,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                item.sellingPoint?.let { point ->
                    Text(
                        text = point,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.padding(top = 2.dp),
                    )
                }
                Spacer(modifier = Modifier.weight(1f))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = formatPriceRange(item),
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Spacer(modifier = Modifier.weight(1f))
                    Text(
                        text = item.categoryName ?: "未分类",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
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
        OutlinedButton(onClick = onRetry, shape = RoundedCornerShape(16.dp)) { Text(text = "重新加载") }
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
