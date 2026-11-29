package com.tizhi.feature.result

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ResultUrlTest {

    @Test
    fun `report url joins base and session`() {
        assertEquals(
            "http://10.0.2.2:3000/v1/assessments/abc123/report?format=html",
            ResultUrl.reportUrl("http://10.0.2.2:3000", "abc123"),
        )
    }

    @Test
    fun `report url tolerates trailing slash`() {
        assertEquals(
            "https://api.example.com/v1/assessments/abc123/report?format=html",
            ResultUrl.reportUrl("https://api.example.com/", "abc123"),
        )
        assertEquals(
            "https://api.example.com/v1/assessments/abc123/report?format=html",
            ResultUrl.reportUrl("  https://api.example.com//  ", "abc123"),
        )
    }

    @Test
    fun `report url encodes session id`() {
        assertTrue(ResultUrl.reportUrl("http://h", "a b/c").contains("a+b%2Fc"))
    }

    @Test
    fun `blank session id is rejected`() {
        try {
            ResultUrl.reportUrl("http://h", "   ")
            throw AssertionError("空 sessionId 应当被拒绝")
        } catch (expected: IllegalArgumentException) {
            assertTrue(expected.message.orEmpty().contains("sessionId"))
        }
    }

    @Test
    fun `auth headers only when token present`() {
        assertTrue(ResultUrl.authHeaders(null).isEmpty())
        assertTrue(ResultUrl.authHeaders("  ").isEmpty())
        assertEquals(
            mapOf("Authorization" to "Bearer token-1"),
            ResultUrl.authHeaders("token-1"),
        )
    }
}
