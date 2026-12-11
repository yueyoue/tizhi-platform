package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ConsentBodyTest {
    @Test
    fun `privacy policy grant body carries only privacy policy item`() {
        val body = ConsentBody.privacyPolicy("1.0.0")
        assertTrue(body.contains("\"code\":\"privacy_policy\""))
        assertTrue(body.contains("\"version\":\"1.0.0\""))
        assertTrue(!body.contains("health_data"))
        assertTrue(!body.contains("user_agreement"))
    }

    @Test
    fun `grant path is versioned and fixed`() {
        assertEquals("/v1/consents/grant", ConsentQuery.GRANT_PATH)
    }
}
