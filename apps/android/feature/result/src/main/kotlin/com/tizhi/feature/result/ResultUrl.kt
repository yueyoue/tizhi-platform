package com.tizhi.feature.result

import java.net.URLEncoder

/**
 * 结果页 URL 与鉴权头（T2.10）。
 *
 * 结果页就是 T2.6 服务端渲染的报告 HTML（`GET /v1/assessments/:id/report?format=html`）。
 * WebView 首请求带 Bearer token；页面自包含（无外链、无脚本），因此不依赖子资源请求头。
 * 纯函数、无 Android 依赖，可直接单测。
 */
object ResultUrl {
    const val REPORT_PATH_TEMPLATE = "/v1/assessments/%s/report?format=html"

    /** 拼接结果页地址：容忍 baseUrl 末尾斜杠；sessionId 为空直接拒绝（避免请求到错误路径） */
    fun reportUrl(baseUrl: String, sessionId: String): String {
        require(sessionId.isNotBlank()) { "sessionId 不能为空" }
        require(baseUrl.isNotBlank()) { "baseUrl 不能为空" }
        val normalizedBase = baseUrl.trim().trimEnd('/')
        val encodedId = URLEncoder.encode(sessionId.trim(), "UTF-8")
        return normalizedBase + REPORT_PATH_TEMPLATE.format(encodedId)
    }

    /** 首请求头：无 token 时返回空（由调用方展示「未登录」态） */
    fun authHeaders(token: String?): Map<String, String> =
        if (token.isNullOrBlank()) {
            emptyMap()
        } else {
            mapOf("Authorization" to "Bearer ${token.trim()}")
        }
}
