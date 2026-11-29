package com.tizhi.feature.advice

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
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
import com.tizhi.core.network.FoodItem
import com.tizhi.core.network.MockAdviceApi

/**
 * 食材清单页（T2.11，§4.1.10「查看食材清单」入口）。
 *
 * 与建议页分开是刻意的：建议页不挂商品，用户主动进入食材清单才完成场景切换；
 * 本页只展示白名单食材通用名，不含品牌、价格与购买入口。
 */
@Composable
fun FoodListScreen(api: AdviceApi? = null) {
    val adviceApi = remember(api) { api ?: MockAdviceApi() }
    var foods by remember { mutableStateOf<List<FoodItem>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(adviceApi) {
        error = null
        runCatching { adviceApi.foods() }
            .onSuccess { items -> foods = items }
            .onFailure { failure -> error = failure.message ?: "食材清单加载失败" }
    }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "食材清单", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "以下为建议库收录的常见食材，仅作日常烹饪参考",
            style = MaterialTheme.typography.bodySmall,
        )
        Spacer(modifier = Modifier.height(12.dp))

        val loaded = foods
        val failure = error
        when {
            failure != null -> Text(
                text = failure,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodyMedium,
            )

            loaded == null -> Text(text = "加载中…", style = MaterialTheme.typography.bodyMedium)

            else -> LazyColumn(modifier = Modifier.weight(1f)) {
                items(loaded, key = { it.code }) { food ->
                    Text(text = food.name, style = MaterialTheme.typography.bodyLarge)
                }
            }
        }
    }
}
