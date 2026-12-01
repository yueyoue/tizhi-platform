@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.tizhi.app

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.tizhi.core.design.ShiChenClock
import com.tizhi.core.design.TizhiIcons
import java.time.LocalTime
import kotlinx.coroutines.delay

/**
 * 首页（UI v3 / 薄荷绿）：时辰表盘 + 时辰任务 + 健康状态大图 + 四入口 + 知识横滑 + 商城 banner + 今日计划入口。
 *
 * 健康状态大图直接用设计稿里的成品横幅（图内已有文案），不在图上二次叠字。
 */
@Composable
fun HomeScreen(
    onStartAssessment: () -> Unit,
    onOpenKnowledge: () -> Unit,
    onOpenArticle: (String) -> Unit,
    onOpenStore: () -> Unit,
    onOpenPlan: () -> Unit,
) {
    var now by remember { mutableStateOf(LocalTime.now()) }
    LaunchedEffect(Unit) {
        while (true) {
            delay(15_000)
            now = LocalTime.now()
        }
    }
    val shichen = SHICHEN[(now.hour + 1) / 2 % 12]

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 26.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { HomeHeader(onOpenPlan) }
        item { ShiChenCard(hour = now.hour, minute = now.minute, shichen = shichen) }
        item { TaskCard() }
        item { HealthStatusCard(onStartAssessment, onOpenKnowledge, onOpenStore) }
        item { KnowledgeSection(onOpenKnowledge, onOpenArticle) }
        item { ShopBanner(onOpenStore) }
    }
}

@Composable
private fun HomeHeader(onOpenPlan: () -> Unit) {
    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column {
            Text(text = "中医养生", style = MaterialTheme.typography.headlineSmall)
            Text(
                text = "小雪 · 养藏为先",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Spacer(modifier = Modifier.weight(1f))
        Surface(
            onClick = onOpenPlan,
            shape = RoundedCornerShape(99.dp),
            color = MaterialTheme.colorScheme.primaryContainer,
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = TizhiIcons.Calendar,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(16.dp),
                )
                Spacer(modifier = Modifier.width(5.dp))
                Text(
                    text = "今日计划 ${TodayPlan.done}",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
        }
    }
}

@Composable
private fun ShiChenCard(hour: Int, minute: Int, shichen: ShiChenInfo) {
    Surface(
        shape = RoundedCornerShape(22.dp),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 1.dp,
    ) {
        Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Surface(
                        shape = RoundedCornerShape(99.dp),
                        color = MaterialTheme.colorScheme.primaryContainer,
                    ) {
                        Text(
                            text = shichen.name,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp),
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "${shichen.meridian}当令",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = shichen.advice,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurface,
                )
            }
            Spacer(modifier = Modifier.width(12.dp))
            ShiChenClock(
                hour = hour,
                minute = minute,
                shichen = shichen.name,
                modifier = Modifier.size(92.dp),
            )
        }
    }
}

@Composable
private fun TaskCard() {
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.secondaryContainer,
    ) {
        Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(46.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color.White),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = "胃",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(text = "按时吃早餐", style = MaterialTheme.typography.titleSmall)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "+20 积分",
                        style = MaterialTheme.typography.labelMedium,
                        color = Color(0xFFE69500),
                    )
                }
                Text(
                    text = "七分饱，细嚼慢咽，养胃气 · VIP ×2",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 2.dp),
                )
            }
            TextButton(onClick = {}) {
                Text(text = "完成", style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}

@Composable
private fun HealthStatusCard(
    onStartAssessment: () -> Unit,
    onOpenKnowledge: () -> Unit,
    onOpenStore: () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(22.dp),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 1.dp,
    ) {
        Column {
            Image(
                painter = painterResource(id = R.drawable.health_status),
                contentDescription = "健康状态：3D 身体 · 全身健康与状态管理",
                contentScale = ContentScale.FillWidth,
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(401f / 132f)
                    .clip(RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp))
                    .clickable(onClick = onStartAssessment),
            )
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 14.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
            ) {
                HomeEntry(TizhiIcons.Heart, "测体质", onStartAssessment)
                HomeEntry(TizhiIcons.Chat, "问顾问", onStartAssessment)
                HomeEntry(TizhiIcons.Knowledge, "学知识", onOpenKnowledge)
                HomeEntry(TizhiIcons.Store, "逛商城", onOpenStore)
            }
        }
    }
}

@Composable
private fun HomeEntry(icon: ImageVector, label: String, onClick: () -> Unit) {
    Column(
        modifier = Modifier
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(
            modifier = Modifier
                .size(54.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(MaterialTheme.colorScheme.secondaryContainer),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(26.dp),
            )
        }
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.padding(top = 6.dp),
        )
    }
}

@Composable
private fun KnowledgeSection(onOpenKnowledge: () -> Unit, onOpenArticle: (String) -> Unit) {
    Column {
        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text(text = "养生知识", style = MaterialTheme.typography.titleMedium)
            Spacer(modifier = Modifier.weight(1f))
            Text(
                text = "全部 ›",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.clickable(onClick = onOpenKnowledge),
            )
        }
        Spacer(modifier = Modifier.height(10.dp))
        LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            items(HOME_ARTICLES) { article ->
                KnowledgeCard(article = article, onClick = { onOpenArticle(article.id) })
            }
        }
    }
}

@Composable
private fun KnowledgeCard(article: HomeArticle, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surface,
        modifier = Modifier.width(178.dp),
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Surface(shape = RoundedCornerShape(99.dp), color = MaterialTheme.colorScheme.primaryContainer) {
                Text(
                    text = article.tag,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                )
            }
            Text(
                text = article.title,
                style = MaterialTheme.typography.titleSmall,
                maxLines = 2,
                modifier = Modifier.padding(top = 8.dp),
            )
            Text(
                text = article.meta,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 6.dp),
            )
        }
    }
}

@Composable
private fun ShopBanner(onOpenStore: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(128.dp)
            .clip(RoundedCornerShape(22.dp))
            .background(
                Brush.horizontalGradient(listOf(Color(0xFFD9F2E9), Color(0xFFF2FBF7))),
            )
            .clickable(onClick = onOpenStore)
            .padding(horizontal = 18.dp),
    ) {
        Column(modifier = Modifier.align(Alignment.CenterStart)) {
            Text(
                text = "小雪温补节",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.primary,
            )
            Text(
                text = "黄芪 · 山药 · 艾草足浴",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 2.dp),
            )
            Surface(
                shape = RoundedCornerShape(99.dp),
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.padding(top = 10.dp),
            ) {
                Text(
                    text = "去商城 ›",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                )
            }
        }
        Box(
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .size(66.dp)
                .clip(CircleShape)
                .background(Color(0x33FFFFFF)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = TizhiIcons.Store,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(30.dp),
            )
        }
    }
}

private data class ShiChenInfo(val name: String, val meridian: String, val advice: String)

private val SHICHEN = listOf(
    ShiChenInfo("子时", "胆经", "夜深人静，宜入睡养胆气。"),
    ShiChenInfo("丑时", "肝经", "肝经当令，深睡以养肝血。"),
    ShiChenInfo("寅时", "肺经", "肺经当令，熟睡助肺气宣发。"),
    ShiChenInfo("卯时", "大肠经", "起床先喝温水，帮助排便。"),
    ShiChenInfo("辰时", "胃经", "辰时胃经当令，宜趁热吃早餐暖胃。"),
    ShiChenInfo("巳时", "脾经", "脾经当令，适合做点轻活动。"),
    ShiChenInfo("午时", "心经", "午时小憩 20 分钟，养心安神。"),
    ShiChenInfo("未时", "小肠经", "午后多喝温水，帮助吸收。"),
    ShiChenInfo("申时", "膀胱经", "申时多喝水，起身走动。"),
    ShiChenInfo("酉时", "肾经", "傍晚温养肾气，少吃生冷。"),
    ShiChenInfo("戌时", "心包经", "戌时放松情绪，别剧烈运动。"),
    ShiChenInfo("亥时", "三焦经", "亥时准备入睡，少看屏幕。"),
)

private data class HomeArticle(val id: String, val tag: String, val title: String, val meta: String)

private val HOME_ARTICLES = listOf(
    HomeArticle("k1", "体质常识", "九种体质到底差在哪", "阅读约 4 分钟"),
    HomeArticle("k3", "食材知识", "看配料表：谷物粉怎么选", "阅读约 5 分钟"),
    HomeArticle("k4", "答疑", "评测结果多久测一次", "阅读约 2 分钟"),
)
