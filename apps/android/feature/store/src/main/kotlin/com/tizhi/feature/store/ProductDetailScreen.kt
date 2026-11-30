package com.tizhi.feature.store

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.StoreProduct
import com.tizhi.core.network.StoreSku
import com.tizhi.core.network.StorefrontApi

/**
 * 商品详情（D3）：`GET /v1/products/:id`。规格选择只影响展示，加购在 D4 接入。
 *
 * 金额同样只读服务端字段，不做本地计算；下架/草稿商品服务端返回 404，这里按错误态展示。
 */
@Composable
fun ProductDetailScreen(api: StorefrontApi, productId: String, onBack: () -> Unit) {
    var product by remember { mutableStateOf<StoreProduct?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var selectedSkuId by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(api, productId) {
        error = null
        runCatching { api.product(productId) }
            .onSuccess { loaded ->
                product = loaded
                selectedSkuId = loaded.skus.firstOrNull()?.id
            }
            .onFailure { failure ->
                error = failure.message ?: "商品加载失败"
            }
    }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        TextButton(onClick = onBack) { Text(text = "← 返回商城") }

        val snapshot = product
        val failure = error
        when {
            snapshot == null && failure != null -> Text(
                text = failure,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodyMedium,
            )

            snapshot == null -> Text(text = "商品加载中…", style = MaterialTheme.typography.bodyMedium)

            else -> ProductBody(snapshot, selectedSkuId) { skuId -> selectedSkuId = skuId }
        }
    }
}

@Composable
private fun ProductBody(product: StoreProduct, selectedSkuId: String?, onSelectSku: (String) -> Unit) {
    val selected = product.skus.firstOrNull { sku -> sku.id == selectedSkuId } ?: product.skus.firstOrNull()

    Text(text = product.title, style = MaterialTheme.typography.headlineSmall)
    product.sellingPoint?.let { point ->
        Text(text = point, style = MaterialTheme.typography.bodyMedium)
    }
    Spacer(modifier = Modifier.height(8.dp))
    PriceRow(selected)
    TaxonomySection(product)
    SkuSection(product.skus, selectedSkuId, onSelectSku)
    AttributeSection(product.attributes)
    DetailSection(product.detail)

    Spacer(modifier = Modifier.height(16.dp))
    OutlinedButton(onClick = {}, enabled = false, modifier = Modifier.fillMaxWidth()) {
        Text(text = "加入购物车（D4 接入）")
    }
}

@Composable
private fun PriceRow(selected: StoreSku?) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
            text = selected?.let { sku -> formatPrice(sku.priceCents) } ?: "暂无报价",
            style = MaterialTheme.typography.headlineSmall,
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(modifier = Modifier.width(12.dp))
        Text(text = stockLabel(selected), style = MaterialTheme.typography.bodySmall)
    }
}

private fun stockLabel(sku: StoreSku?): String = when {
    sku == null -> ""
    sku.stock > 0 -> "库存 ${sku.stock}"
    else -> "暂时缺货"
}

@Composable
private fun TaxonomySection(product: StoreProduct) {
    product.categoryName?.let { name ->
        Spacer(modifier = Modifier.height(8.dp))
        Text(text = "分类：$name", style = MaterialTheme.typography.bodySmall)
    }
    if (product.tags.isNotEmpty()) {
        Text(
            text = "标签：" + product.tags.joinToString(" · ") { tag -> tag.name },
            style = MaterialTheme.typography.bodySmall,
        )
    }
}

@Composable
private fun SkuSection(skus: List<StoreSku>, selectedSkuId: String?, onSelectSku: (String) -> Unit) {
    if (skus.isEmpty()) return
    Spacer(modifier = Modifier.height(12.dp))
    Text(text = "规格", style = MaterialTheme.typography.titleMedium)
    skus.forEach { sku ->
        SkuRow(sku = sku, selected = sku.id == selectedSkuId, onClick = { onSelectSku(sku.id) })
    }
}

@Composable
private fun AttributeSection(attributes: Map<String, String>) {
    if (attributes.isEmpty()) return
    Spacer(modifier = Modifier.height(12.dp))
    Text(text = "参数", style = MaterialTheme.typography.titleMedium)
    attributes.forEach { (key, value) ->
        Text(text = "$key：$value", style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun DetailSection(detail: String) {
    if (detail.isBlank()) return
    Spacer(modifier = Modifier.height(12.dp))
    Text(text = "商品说明", style = MaterialTheme.typography.titleMedium)
    Text(text = detail, style = MaterialTheme.typography.bodyMedium)
}

@Composable
private fun SkuRow(sku: StoreSku, selected: Boolean, onClick: () -> Unit) {
    FilterChip(
        selected = selected,
        onClick = onClick,
        label = { Text(text = "${sku.spec} · ${formatPrice(sku.priceCents)}") },
        modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
    )
}
