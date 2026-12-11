package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PrivacyPolicyJsonTest {
    @Test
    fun `parse privacy policy keeps version sections and sdk list`() {
        val policy = PrivacyPolicyJson.parse(
            """
            {"version":"1.0.0","effectiveAt":"2026-11-29T00:00:00.000Z","title":"隐私政策",
             "intro":"仅收集必要信息",
             "sections":[{"heading":"采集边界","body":"不采集人脸、舌象照片"},
                         {"heading":"健康数据的单独同意","body":"需单独同意"}],
             "collectedItems":[{"category":"健康与评测","fields":"限选作答","purpose":"体质判定",
                                "necessity":"敏感个人信息，需单独同意","retention":"撤回后停止处理"}],
             "sdkStatement":"一期未接入任何第三方统计、广告、推送、人脸/舌象识别 SDK",
             "sdks":[{"name":"HttpURLConnection","provider":"Google / AOSP","purpose":"请求自有 API",
                      "fields":"不自行采集","note":"同意前不发起采集请求"},
                     {"name":"统计 SDK","provider":"未接入","purpose":"一期不接入","fields":"无",
                      "note":"新增前更新清单"}],
             "rights":[{"title":"撤回同意","description":"撤回后评测接口不再放行"}],
             "contact":"feedback@example.com","disclaimer":"演示版占位"}
            """.trimIndent(),
        )

        assertEquals("1.0.0", policy.version)
        assertEquals("2026-11-29T00:00:00.000Z", policy.effectiveAt)
        assertEquals("隐私政策", policy.title)
        assertEquals("仅收集必要信息", policy.intro)
        assertEquals(listOf("采集边界", "健康数据的单独同意"), policy.sections.map { it.heading })
        assertTrue(policy.sections.first().body.contains("舌象"))
        assertEquals(1, policy.collectedItems.size)
        assertEquals("健康与评测", policy.collectedItems.first().category)
        assertTrue(policy.collectedItems.first().necessity.contains("单独同意"))
        assertTrue(policy.sdkStatement.contains("未接入"))
        assertEquals(2, policy.sdks.size)
        assertEquals("Google / AOSP", policy.sdks.first().provider)
        assertEquals("未接入", policy.sdks.last().provider)
        assertEquals("无", policy.sdks.last().fields)
        assertEquals("撤回同意", policy.rights.first().title)
        assertTrue(policy.disclaimer.contains("演示"))
    }

    @Test
    fun `privacy policy path is versioned`() {
        assertEquals("/v1/site/privacy-policy", PrivacyPolicyQuery.PATH)
    }
}
