package com.tizhi.feature.result

import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView

/**
 * 结果页容器（T2.10，需求 §3-T2.10）：WebView 装载服务端 H5 结果页。
 *
 * - 预加载：页面未结束时显示骨架屏（进度条 + 「结果生成中」），完成后撤下；
 * - 兜底：网络/HTTP 错误显示错误态 + 重试，不让用户停在白屏；
 * - 安全：JavaScript 关闭（页面自包含、与渲染层「无脚本」一致），禁止 file/content 访问，
 *   拦截外部跳转（结果页不得变成浏览器）；
 * - 鉴权：首请求带 Bearer token；无 token 时直接显示「未登录」（Android 登录流程未接，见设计稿 §5）。
 */
@Composable
fun ResultScreen(
    baseUrl: String,
    sessionId: String,
    token: String? = null,
    onOpenAdvice: (() -> Unit)? = null,
) {
    val headers = remember(token) { ResultUrl.authHeaders(token) }
    var webView by remember { mutableStateOf<WebView?>(null) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    if (headers.isEmpty()) {
        MissingSessionPage()
        return
    }

    val url = remember(baseUrl, sessionId) { ResultUrl.reportUrl(baseUrl, sessionId) }

    Column(modifier = Modifier.fillMaxSize()) {
        Box(modifier = Modifier.weight(1f)) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { context ->
                    WebView(context).apply {
                        settings.javaScriptEnabled = false
                        settings.allowFileAccess = false
                        settings.allowContentAccess = false
                        webViewClient = object : WebViewClient() {
                            override fun onPageFinished(view: WebView?, url: String?) {
                                loading = false
                            }

                            override fun onReceivedError(
                                view: WebView?,
                                request: WebResourceRequest?,
                                errorResponse: WebResourceError?,
                            ) {
                                loading = false
                                error = "结果加载失败，请检查网络后重试"
                            }

                            override fun shouldOverrideUrlLoading(
                                view: WebView?,
                                request: WebResourceRequest?,
                            ): Boolean = true
                        }
                        loadUrl(url, headers)
                        webView = this
                    }
                },
                update = { view -> webView = view },
            )

            if (loading) {
                Skeleton()
            }

            error?.let { message ->
                ErrorOverlay(
                    message = message,
                    onRetry = {
                        error = null
                        loading = true
                        webView?.reload()
                    },
                )
            }
        }

        // §4.1.9 ⑤ 建议入口：结果页底部进入原生建议页（WebView 内不挂商品/链接）
        if (onOpenAdvice != null) {
            Button(
                onClick = onOpenAdvice,
                modifier = Modifier.fillMaxWidth().padding(16.dp),
            ) {
                Text(text = "查看健康建议")
            }
        }
    }
}

@Composable
private fun Skeleton() {
    Surface(modifier = Modifier.fillMaxSize()) {
        Column(modifier = Modifier.padding(16.dp)) {
            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            Spacer(modifier = Modifier.height(12.dp))
            Text(text = "结果生成中…", style = MaterialTheme.typography.bodyMedium)
            Text(
                text = "标签与建议按本次作答生成，通常 1 秒内完成",
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}

@Composable
private fun ErrorOverlay(message: String, onRetry: () -> Unit) {
    Surface(modifier = Modifier.fillMaxSize()) {
        Column(
            modifier = Modifier.fillMaxSize().padding(24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(text = message, style = MaterialTheme.typography.bodyLarge)
            Spacer(modifier = Modifier.height(12.dp))
            Button(onClick = onRetry) {
                Text(text = "重试")
            }
        }
    }
}

@Composable
private fun MissingSessionPage() {
    Surface(modifier = Modifier.fillMaxSize()) {
        Column(
            modifier = Modifier.fillMaxSize().padding(24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(text = "未登录，无法查看评测结果", style = MaterialTheme.typography.bodyLarge)
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "结果页需要登录态；登录流程接入后自动恢复",
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}
