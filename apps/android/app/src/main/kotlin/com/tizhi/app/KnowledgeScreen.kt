@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.tizhi.app

import androidx.compose.foundation.Image
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.tizhi.core.design.TizhiIcons

/** 知识内容（后端内容模块未上线，本轮用本地静态内容，落地后替换为接口数据） */
data class KnowledgeArticle(
    val id: String,
    val title: String,
    val category: String,
    val minutes: String,
    val lead: String,
    val paras: List<String>,
    val keys: List<String>,
)

object KnowledgeContent {
    val categories = listOf("全部", "体质常识", "四季养生", "食材知识", "答疑")

    val articles = listOf(
        KnowledgeArticle(
            id = "k1",
            title = "九种体质到底差在哪",
            category = "体质常识",
            minutes = "4 分钟",
            lead = "同样是怕冷、同样容易累，背后的体质可能完全不同。先弄清差异，再谈怎么调整。",
            paras = listOf(
                "体质是长期形成的身体状态，和先天、年龄、作息、饮食都有关系。国标把常见体质分成九类，大多数人是两三种倾向叠加。",
                "判断体质不建议靠单个症状。比如手脚凉并不等于阳虚，还要看是否怕风、精神是否不足、睡眠和大便情况。",
                "量表的价值在于把主观感受变成可比较的分数。分数高不代表生病，只代表这一类倾向更明显。",
            ),
            keys = listOf("九种体质是倾向分类，不是疾病诊断", "多数人存在两种以上倾向叠加", "量表分数适合看趋势，不建议只测一次"),
        ),
        KnowledgeArticle(
            id = "k2",
            title = "跟着日照调整四季作息",
            category = "四季养生",
            minutes = "3 分钟",
            lead = "作息不用复杂，先把入睡与起床时间固定下来，再按季节微调。",
            paras = listOf(
                "冬天日照短，起床时间可以比夏天晚半小时；关键是每天相差不超过一小时。",
                "睡前一小时把屏幕放远，房间光线调暗，入睡会更容易。",
                "午休控制在 30 分钟内，超过容易影响夜间睡眠。",
            ),
            keys = listOf("固定起床时间比固定入睡时间更有效", "冬天可比夏天晚起 30 分钟", "午休不超过 30 分钟"),
        ),
        KnowledgeArticle(
            id = "k3",
            title = "看配料表：谷物粉怎么选",
            category = "食材知识",
            minutes = "5 分钟",
            lead = "选谷物粉只看三件事：配料顺序、添加糖、每袋份量。",
            paras = listOf(
                "配料表按用量从多到少排列，第一位应是谷物本身，而不是糖或植脂末。",
                "独立小袋更适合控制份量，也方便带到办公室。",
                "冲调时先加水再放粉，更容易搅匀，不易结块。",
            ),
            keys = listOf("配料第一位应是谷物", "避开配料表前两位有糖的产品", "独立小袋更好控制份量"),
        ),
        KnowledgeArticle(
            id = "k4",
            title = "评测结果会变吗？多久测一次",
            category = "答疑",
            minutes = "2 分钟",
            lead = "体质会随作息、季节、年龄变化，建议每 3 个月复测一次。",
            paras = listOf(
                "短期内结果波动，多数是最近作息或饮食变化导致的。",
                "复测时按最近三个月的真实感受作答，不需要刻意回忆某一天。",
                "如果分数变化明显，先看作息和饮食是否有大调整。",
            ),
            keys = listOf("建议每 3 个月复测", "按最近三个月的感受作答", "分数波动先看作息与饮食"),
        ),
    )

    fun find(id: String): KnowledgeArticle? = articles.firstOrNull { article -> article.id == id }
}

/** 知识列表（UI v2）：分类筛选 + 列表 + 免责声明 */
@Composable
fun KnowledgeScreen(onOpenArticle: (String) -> Unit) {
    var filter by remember { mutableStateOf("全部") }
    val visible = KnowledgeContent.articles.filter { article -> filter == "全部" || article.category == filter }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(text = "养生知识", style = MaterialTheme.typography.headlineSmall)
            Spacer(modifier = Modifier.weight(1f))
            Text(
                text = "科普",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            KnowledgeContent.categories.forEach { category ->
                FilterChip(
                    selected = filter == category,
                    onClick = { filter = category },
                    label = { Text(text = category) },
                )
            }
        }
        LazyColumn(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(visible, key = { article -> article.id }) { article ->
                KnowledgeCard(article = article, onClick = { onOpenArticle(article.id) })
            }
            item {
                Text(
                    text = "内容为健康科普，不构成诊疗建议；如有不适请就医。",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(vertical = 12.dp),
                )
            }
        }
    }
}

@Composable
private fun KnowledgeCard(article: KnowledgeArticle, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surface,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(modifier = Modifier.padding(13.dp), verticalAlignment = Alignment.CenterVertically) {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.primaryContainer,
                modifier = Modifier.width(82.dp).height(82.dp),
            ) {
                Column(
                    modifier = Modifier.fillMaxSize(),
                    verticalArrangement = Arrangement.Center,
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = article.category.take(2),
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                    )
                }
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(text = article.title, style = MaterialTheme.typography.titleSmall, maxLines = 2)
                Text(
                    text = "${article.category} · ${article.minutes}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 6.dp),
                )
                Text(
                    text = article.lead,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    modifier = Modifier.padding(top = 4.dp),
                )
            }
        }
    }
}

/** 知识详情（UI v2） */
@Composable
fun KnowledgeDetailScreen(articleId: String, onBack: () -> Unit) {
    val article = KnowledgeContent.find(articleId)
    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
    ) {
        Surface(onClick = onBack, shape = MaterialTheme.shapes.small, color = MaterialTheme.colorScheme.surface) {
            Row(modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(imageVector = TizhiIcons.Home, contentDescription = null, tint = MaterialTheme.colorScheme.onSurface)
                Spacer(modifier = Modifier.width(8.dp))
                Text(text = "知识", style = MaterialTheme.typography.labelLarge)
            }
        }
        if (article == null) {
            Text(text = "内容不存在", style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 24.dp))
            return@Column
        }
        Image(
            painter = painterResource(id = R.drawable.article_cover),
            contentDescription = "文章封面",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxWidth().height(180.dp).padding(top = 12.dp)
                .clip(RoundedCornerShape(24.dp)),
        )
        Text(text = article.title, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(top = 14.dp))
        Text(
            text = "${article.category} · 阅读约 ${article.minutes}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(
            text = article.lead,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 12.dp),
        )
        article.paras.forEach { paragraph ->
            Text(text = paragraph, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 10.dp))
        }
        Surface(
            shape = MaterialTheme.shapes.medium,
            color = MaterialTheme.colorScheme.surfaceVariant,
            modifier = Modifier.fillMaxWidth().padding(top = 14.dp),
        ) {
            Column(modifier = Modifier.padding(15.dp)) {
                Text(
                    text = "要点",
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.primary,
                )
                article.keys.forEach { key ->
                    Text(
                        text = "· $key",
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(top = 6.dp),
                    )
                }
            }
        }
        Text(
            text = "内容为健康科普，不构成诊疗建议；如有不适请就医。",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(vertical = 14.dp),
        )
    }
}
