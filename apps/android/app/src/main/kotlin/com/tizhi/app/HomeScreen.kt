@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.tizhi.app

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.tizhi.core.design.TizhiIcons
import com.tizhi.core.network.StoreProductSummary
import com.tizhi.core.network.StorefrontApi

/**
 * 首页（UI v2）：节气 hero + 体质状态卡 + 四快捷入口 + 今日建议 + 精选知识 + 商城精选。
 * 商品数据走真实前台接口；无图时用首字色块占位（不伪造图片）。
 */
@Composable
fun HomeScreen(
    storefrontApi: StorefrontApi,
    hasResult: Boolean,
    onStartAssessment: () -> Unit,
    onOpenKnowledge: () -> Unit,
    onOpenArticle: (String) -> Unit,
    onOpenStore: () -> Unit,
) {
    var products by remember { mutableStateOf<List<StoreProductSummary>>(emptyList()) }

    LaunchedEffect(storefrontApi) {
        runCatching { storefrontApi.products(limit = 2) }
            .onSuccess { page -> products = page.items }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { GreetingRow() }
        item { HeroCard() }
        item { BodyStatusCard(hasResult = hasResult, onStartAssessment = onStartAssessment) }
        item {
            QuickActions(
                onStartAssessment = onStartAssessment,
                onOpenKnowledge = onOpenKnowledge,
                onOpenStore = onOpenStore,
            )
        }
        item { AdviceSection() }
        item { KnowledgePreview(onOpenKnowledge = onOpenKnowledge, onOpenArticle = onOpenArticle) }
        item { StorePreview(products = products, onOpenStore = onOpenStore) }
        item { Spacer(modifier = Modifier.height(8.dp)) }
    }
}

@Composable
private fun GreetingRow() {
    Row(
        modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column {
            Text(
                text = "早上好，演示用户",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(
                text = "今天也要照顾好自己",
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onPrimaryContainer,
            )
        }
        Spacer(modifier = Modifier.weight(1f))
        Box(
            modifier = Modifier.size(44.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = "演",
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onPrimaryContainer,
            )
        }
    }
}

@Composable
private fun HeroCard() {
    Box(modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp))) {
        Image(
            painter = painterResource(id = R.drawable.home_hero),
            contentDescription = "节气养生插画",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxWidth().height(196.dp),
        )
        Column(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(12.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(Color(0xF2F3F6F1))
                .padding(horizontal = 12.dp, vertical = 9.dp),
        ) {
            Text(
                text = "大雪 · 今日建议",
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onPrimaryContainer,
            )
            Text(
                text = "早睡、热食、慢走，先把作息稳住",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun BodyStatusCard(hasResult: Boolean, onStartAssessment: () -> Unit) {
    Surface(shape = MaterialTheme.shapes.large, color = MaterialTheme.colorScheme.surface, modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(18.dp)) {
            if (hasResult) {
                Text(
                    text = "最近一次评测 · 平和质偏气虚",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text(
                    text = "综合得分 72，建议从作息入手",
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.padding(top = 4.dp),
                )
                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 12.dp).height(44.dp),
                    verticalAlignment = Alignment.Bottom,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    listOf(72, 58, 41, 46, 38, 35, 28, 33).forEachIndexed { index, value ->
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height((44 * value / 72).dp)
                                .clip(RoundedCornerShape(6.dp))
                                .background(
                                    if (index == 0) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.primaryContainer,
                                ),
                        )
                    }
                }
                Button(
                    onClick = onStartAssessment,
                    modifier = Modifier.fillMaxWidth().padding(top = 14.dp),
                ) {
                    Text(text = "重新评测")
                }
            } else {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "还没有完成体质评测",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = "先花 5 分钟，认识自己的体质",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onPrimaryContainer,
                            modifier = Modifier.padding(top = 4.dp),
                        )
                    }
                    Button(onClick = onStartAssessment) { Text(text = "开始评测") }
                }
            }
            Text(
                text = "量表基于《中医体质分类与判定》，结果仅作健康参考。",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 10.dp),
            )
        }
    }
}

@Composable
private fun QuickActions(onStartAssessment: () -> Unit, onOpenKnowledge: () -> Unit, onOpenStore: () -> Unit) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        QuickAction(TizhiIcons.Check, "测体质", onStartAssessment, Modifier.weight(1f))
        QuickAction(TizhiIcons.Advisor, "问顾问", onStartAssessment, Modifier.weight(1f))
        QuickAction(TizhiIcons.Knowledge, "学知识", onOpenKnowledge, Modifier.weight(1f))
        QuickAction(TizhiIcons.Store, "逛商城", onOpenStore, Modifier.weight(1f))
    }
}

@Composable
private fun QuickAction(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier,
) {
    Surface(
        onClick = onClick,
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        modifier = modifier,
    ) {
        Column(
            modifier = Modifier.padding(vertical = 13.dp, horizontal = 6.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Icon(imageVector = icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Text(text = label, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 8.dp))
        }
    }
}

@Composable
private fun AdviceSection() {
    Column {
        Row(verticalAlignment = Alignment.Bottom) {
            Text(text = "今日建议", style = MaterialTheme.typography.titleMedium)
            Spacer(modifier = Modifier.weight(1f))
            Text(
                text = "客观行为建议",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        AdviceItem(TizhiIcons.Clock, "作息", "23:00 前入睡，睡前一小时不看屏幕。")
        AdviceItem(TizhiIcons.Bowl, "饮食", "早餐加一份谷物，再配一份蛋白质。")
        AdviceItem(TizhiIcons.Check, "活动", "饭后散步 20 分钟，心率微微上升即可。")
    }
}

@Composable
private fun AdviceItem(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    detail: String,
) {
    Surface(
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
    ) {
        Row(modifier = Modifier.padding(15.dp)) {
            Box(
                modifier = Modifier.size(32.dp).clip(RoundedCornerShape(11.dp))
                    .background(MaterialTheme.colorScheme.primaryContainer),
                contentAlignment = Alignment.Center,
            ) {
                Icon(imageVector = icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column {
                Text(text = title, style = MaterialTheme.typography.titleSmall)
                Text(
                    text = detail,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 3.dp),
                )
            }
        }
    }
}

@Composable
private fun KnowledgePreview(onOpenKnowledge: () -> Unit, onOpenArticle: (String) -> Unit) {
    Column {
        SectionHeader(title = "精选知识", action = "全部", onAction = onOpenKnowledge)
        KnowledgeContent.articles.take(2).forEach { article ->
            Surface(
                onClick = { onOpenArticle(article.id) },
                shape = MaterialTheme.shapes.medium,
                color = MaterialTheme.colorScheme.surface,
                modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
            ) {
                Row(modifier = Modifier.padding(13.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier.size(56.dp).clip(RoundedCornerShape(14.dp))
                            .background(MaterialTheme.colorScheme.primaryContainer),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = article.category.take(2),
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onPrimaryContainer,
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(text = article.title, style = MaterialTheme.typography.titleSmall)
                        Text(
                            text = "${article.category} · ${article.minutes}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun StorePreview(products: List<StoreProductSummary>, onOpenStore: () -> Unit) {
    Column {
        SectionHeader(title = "商城精选", action = "去商城", onAction = onOpenStore)
        if (products.isEmpty()) {
            Text(
                text = "商品加载中…",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 8.dp),
            )
            return@Column
        }
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            products.forEach { product ->
                Surface(
                    onClick = onOpenStore,
                    shape = MaterialTheme.shapes.medium,
                    color = MaterialTheme.colorScheme.surface,
                    modifier = Modifier.weight(1f),
                ) {
                    Column {
                        Box(
                            modifier = Modifier.fillMaxWidth().height(94.dp)
                                .background(MaterialTheme.colorScheme.primaryContainer),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = product.title.take(1),
                                style = MaterialTheme.typography.titleLarge,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                            )
                        }
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(text = product.title, style = MaterialTheme.typography.titleSmall, maxLines = 1)
                            Text(
                                text = if (product.minPriceCents == product.maxPriceCents) {
                                    "¥${product.minPriceCents / 100}"
                                } else {
                                    "¥${product.minPriceCents / 100} 起"
                                },
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.padding(top = 4.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SectionHeader(title: String, action: String, onAction: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(text = title, style = MaterialTheme.typography.titleMedium)
        Spacer(modifier = Modifier.weight(1f))
        Text(
            text = action,
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.primary,
            modifier = Modifier.clickable(onClick = onAction).padding(6.dp),
        )
    }
}
