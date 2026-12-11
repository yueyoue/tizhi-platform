package com.tizhi.app

import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/**
 * 首启隐私政策同意门闩（§4.7-3 / A9）。
 *
 * 注意：本 Composable 显示时 DemoRoot 尚未进入组合，演示登录与其他网络请求都不会发生；
 * 政策正文使用随包快照，避免同意前请求服务端造成抓包失败。
 */
@Composable
fun PrivacyConsentGateScreen(
    onAgree: () -> Unit,
    onDecline: () -> Unit,
) {
    val policy = remember { LocalPrivacyPolicy.policy() }
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
            Text(text = "隐私政策", style = MaterialTheme.typography.headlineSmall)
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "首次使用请先阅读并同意隐私政策。同意前本应用不会发起网络请求，也不会生成设备标识或采集个人信息。",
                style = MaterialTheme.typography.bodyMedium,
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "版本 ${policy.version} · 生效日期 ${policy.effectiveAt.take(10)}（本地快照，同意后以服务端公开接口为准）",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(modifier = Modifier.height(8.dp))
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)

            Column(modifier = Modifier.weight(1f).verticalScroll(rememberScrollState())) {
                PrivacyPolicyBody(policy)
            }

            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            Row(
                modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
                horizontalArrangement = Arrangement.End,
            ) {
                TextButton(onClick = onDecline) { Text(text = "不同意并退出") }
                Spacer(modifier = Modifier.width(8.dp))
                Button(onClick = onAgree) { Text(text = "同意并继续") }
            }
        }
    }
}
