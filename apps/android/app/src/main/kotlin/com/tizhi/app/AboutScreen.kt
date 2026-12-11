package com.tizhi.app

import androidx.compose.foundation.border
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
import androidx.compose.material3.Surface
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
import com.tizhi.core.network.Qualifications
import com.tizhi.core.network.QualificationsApi

/**
 * 关于与资质公示（T5.3）：公示五类资质 + 标准依据（§4.3.3 / §8 / A12）。
 * 数据来自服务端公开接口，mock 图用占位框呈现，不加载真实图片。
 */
@Composable
fun AboutScreen(
    api: QualificationsApi,
    onBack: () -> Unit,
    onOpenPrivacyPolicy: () -> Unit,
) {
    var data by remember { mutableStateOf<Qualifications?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(api) {
        runCatching { api.qualifications() }
            .onSuccess { data = it }
            .onFailure { failure -> error = failure.message ?: "资质信息加载失败" }
    }

    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        TextButton(onClick = onBack) { Text(text = "← 返回") }
        Text(text = "关于与资质公示", style = MaterialTheme.typography.headlineSmall)
        Spacer(modifier = Modifier.height(8.dp))

        val value = data
        val failure = error
        when {
            value != null -> QualificationsBody(value, onOpenPrivacyPolicy)
            failure != null -> Text(text = failure, color = MaterialTheme.colorScheme.error)
            else -> Text(text = "资质信息加载中…", style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun QualificationsBody(data: Qualifications, onOpenPrivacyPolicy: () -> Unit) {
    Text(text = "本应用资质信息如下（演示数据）", style = MaterialTheme.typography.titleMedium)
    Spacer(modifier = Modifier.height(8.dp))
    data.docs.forEach { doc ->
        QualificationRow(title = doc.title, number = doc.number, note = doc.note)
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
    }
    QualificationRow(
        title = "生成式AI应用登记",
        number = data.modelRegistration.filingNo,
        note = "${data.modelRegistration.modelName} · ${data.modelRegistration.registrationNo} · ${data.modelRegistration.note}",
    )
    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

    Spacer(modifier = Modifier.height(12.dp))
    Text(text = "判定标准依据", style = MaterialTheme.typography.titleMedium)
    Text(text = data.standard, style = MaterialTheme.typography.bodyMedium)
    Spacer(modifier = Modifier.height(12.dp))
    Text(text = data.disclaimer, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    Spacer(modifier = Modifier.height(12.dp))
    TextButton(onClick = onOpenPrivacyPolicy) { Text(text = "查看隐私政策与 SDK 清单 →") }
}

@Composable
private fun QualificationRow(title: String, number: String, note: String) {
    Spacer(modifier = Modifier.height(12.dp))
    Text(text = title, style = MaterialTheme.typography.titleSmall)
    // mock 图占位框：展示证照位置，不加载真实图片（演示版无真实证照）
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 6.dp)
            .height(56.dp)
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, MaterialTheme.shapes.small),
        color = MaterialTheme.colorScheme.surfaceVariant,
    ) {
        Text(
            text = "示例图（正式版替换为真实证照）",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(12.dp),
        )
    }
    Spacer(modifier = Modifier.height(6.dp))
    Text(text = "编号：$number", style = MaterialTheme.typography.bodyMedium)
    Text(text = note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
}
