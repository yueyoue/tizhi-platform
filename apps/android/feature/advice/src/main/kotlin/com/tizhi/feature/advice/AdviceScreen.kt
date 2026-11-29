package com.tizhi.feature.advice

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.AdviceApi
import com.tizhi.core.network.AdviceContentGuard
import com.tizhi.core.network.AdviceLibrary
import com.tizhi.core.network.AdvicePartition
import com.tizhi.core.network.MockAdviceApi

/**
 * 健康建议页（T2.11，需求 §4.1.10）：四分区固定顺序、页内无商品、底部中性入口「查看食材清单」。
 *
 * 渲染前先过 [AdviceContentGuard]（验收「断言页内无品牌/链接」）：命中品牌/链接/价格/剂量即拒绝展示，
 * 不静默降级成「看起来正常但违规」的页面。
 */
@Composable
fun AdviceScreen(api: AdviceApi? = null, onOpenFoods: () -> Unit = {}) {
    val adviceApi = remember(api) { api ?: MockAdviceApi() }
    var library by remember { mutableStateOf<AdviceLibrary?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(adviceApi) {
        error = null
        runCatching { adviceApi.current() }
            .onSuccess { loaded ->
                val violations = AdviceContentGuard.violations(loaded)
                if (violations.isEmpty()) {
                    library = loaded
                } else {
                    error = "建议内容未通过合规检查，已停止展示"
                }
            }
            .onFailure { failure -> error = failure.message ?: "建议加载失败" }
    }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "健康建议", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "按本次体质倾向给出，不含商品与链接",
            style = MaterialTheme.typography.bodySmall,
        )
        Spacer(modifier = Modifier.height(12.dp))

        val loaded = library
        val failure = error
        when {
            failure != null -> Text(
                text = failure,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodyMedium,
            )

            loaded == null -> Text(text = "建议加载中…", style = MaterialTheme.typography.bodyMedium)

            else -> LazyColumn(modifier = Modifier.weight(1f)) {
                items(loaded.partitions, key = { it.partition }) { partition ->
                    PartitionSection(partition)
                }
            }
        }

        Spacer(modifier = Modifier.height(8.dp))
        OutlinedButton(onClick = onOpenFoods, modifier = Modifier.fillMaxWidth()) {
            Text(text = "查看食材清单")
        }
    }
}

@Composable
private fun PartitionSection(partition: AdvicePartition) {
    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Text(text = partition.label, style = MaterialTheme.typography.titleMedium)
        Spacer(modifier = Modifier.height(4.dp))
        for (entry in partition.entries) {
            Text(text = entry.title, style = MaterialTheme.typography.bodyLarge)
            Text(text = entry.body, style = MaterialTheme.typography.bodyMedium)
            if (entry.foods.isNotEmpty()) {
                Text(
                    text = "可用食材：${entry.foods.joinToString("、") { it.name }}",
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
        }
    }
}
