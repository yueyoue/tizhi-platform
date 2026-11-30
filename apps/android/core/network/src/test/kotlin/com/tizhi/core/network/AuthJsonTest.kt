package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class AuthJsonTest {
    @Test
    fun `parse demo login tokens`() {
        val tokens = AuthJson.parseTokens(
            """{"userId":"u1","accessToken":"access","refreshToken":"refresh","expiresIn":900}""",
        )

        assertEquals("u1", tokens.userId)
        assertEquals("access", tokens.accessToken)
        assertEquals("refresh", tokens.refreshToken)
        assertEquals(900, tokens.expiresIn)
    }

    @Test
    fun `missing access token fails loudly`() {
        assertThrows(IllegalStateException::class.java) {
            AuthJson.parseTokens("""{"userId":"u1"}""")
        }
    }
}
