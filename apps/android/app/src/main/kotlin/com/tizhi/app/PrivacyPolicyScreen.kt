package com.tizhi.app

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.PrivacyPolicy
import com.tizhi.core.network.PrivacyPolicyApi

/**
 * 隐私政策与 SDK 清单（T5.4，§4.7-3 / §9 / A9）：公开接口只读展示。
 * 版本、采集项、SDK 清单与用户权利全部来自服务端，客户端不拼接文案。
 */
@Composable
fun PrivacyPolicyScreen(api: PrivacyPolicyApi, onBack: () -> Unit) {
    var data by remember { mutableStateOf<PrivacyPolicy?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(api) {
        runCatching { api.privacyPolicy() }
            .onSuccess { data = it }
            .onFailure { failure -> error = failure.message ?: "隐私政策加载失败" }
    }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        TextButton(onClick = onBack) { Text(text = "← 返回") }
        Text(text = "隐私政策与 SDK 清单", style = MaterialTheme.typography.headlineSmall)
        Spacer(modifier = Modifier.height(8.dp))

        val value = data
        val failure = error
        when {
            value != null -> PrivacyPolicyBody(value)
            failure != null -> Text(text = failure, color = MaterialTheme.colorScheme.error)
            else -> Text(text = "隐私政策加载中…", style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun PrivacyPolicyBody(policy: PrivacyPolicy) {
    Text(
        text = "版本 ${policy.version} · 生效日期 ${policy.effectiveAt.take(10)}",
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Spacer(modifier = Modifier.height(8.dp))
    Text(text = policy.intro, style = MaterialTheme.typography.bodyMedium)

    SectionTitle(title = "政策正文")
    policy.sections.forEach { section ->
        InfoBlock(title = section.heading, lines = listOf(section.body))
    }

    SectionTitle(title = "个人信息收集清单")
    policy.collectedItems.forEach { item ->
        InfoBlock(
            title = item.category,
            lines = listOf(
                "采集字段：${item.fields}",
                "处理目的：${item.purpose}",
                "必要性：${item.necessity}",
                "保存期限：${item.retention}",
            ),
        )
    }

    SectionTitle(title = "第三方 SDK 清单")
    Text(text = policy.sdkStatement, style = MaterialTheme.typography.bodySmall)
    policy.sdks.forEach { sdk ->
        InfoBlock(
            title = "${sdk.name}（提供方：${sdk.provider}）",
            lines = listOf(
                "用途：${sdk.purpose}",
                "采集字段：${sdk.fields}",
                "说明：${sdk.note}",
            ),
        )
    }

    SectionTitle(title = "用户权利")
    policy.rights.forEach { right ->
        InfoBlock(title = right.title, lines = listOf(right.description))
    }

    SectionTitle(title = "联系我们")
    Text(text = policy.contact, style = MaterialTheme.typography.bodyMedium)
    Spacer(modifier = Modifier.height(12.dp))
    Text(
        text = policy.disclaimer,
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

@Composable
private fun SectionTitle(title: String) {
    Spacer(modifier = Modifier.height(16.dp))
    Text(text = title, style = MaterialTheme.typography.titleMedium)
    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
}

@Composable
private fun InfoBlock(title: String, lines: List<String>) {
    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Text(text = title, style = MaterialTheme.typography.titleSmall)
        lines.forEach { line ->
            Text(
                text = "• $line",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 4.dp),
            )
        }
    }
    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
}
