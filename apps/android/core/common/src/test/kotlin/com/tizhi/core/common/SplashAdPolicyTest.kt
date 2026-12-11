package com.tizhi.core.common

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SplashAdPolicyTest {
    @Test
    fun `ad label and one tap close label are present`() {
        assertEquals("广告", SplashAdPolicy.AD_LABEL)
        assertEquals("关闭", SplashAdPolicy.CLOSE_LABEL)
        assertTrue(SplashAdPolicy.AD_LABEL.isNotBlank())
        assertTrue(SplashAdPolicy.CLOSE_LABEL.isNotBlank())
    }

    @Test
    fun `shake and click through jumps are hard disabled`() {
        assertFalse(SplashAdPolicy.SHAKE_TO_JUMP_ENABLED)
        assertFalse(SplashAdPolicy.CLICK_THROUGH_ENABLED)
    }

    @Test
    fun `compliant when ad label and close button shown without jumps`() {
        assertTrue(
            SplashAdPolicy.isCompliant(
                adLabelShown = true,
                closeButtonShown = true,
                shakeJumpEnabled = false,
                clickThroughEnabled = false,
            ),
        )
    }

    @Test
    fun `missing ad label fails compliance`() {
        assertFalse(
            SplashAdPolicy.isCompliant(
                adLabelShown = false,
                closeButtonShown = true,
                shakeJumpEnabled = false,
                clickThroughEnabled = false,
            ),
        )
    }

    @Test
    fun `hidden close button fails compliance`() {
        assertFalse(
            SplashAdPolicy.isCompliant(
                adLabelShown = true,
                closeButtonShown = false,
                shakeJumpEnabled = false,
                clickThroughEnabled = false,
            ),
        )
    }

    @Test
    fun `shake jump fails compliance`() {
        assertFalse(
            SplashAdPolicy.isCompliant(
                adLabelShown = true,
                closeButtonShown = true,
                shakeJumpEnabled = true,
                clickThroughEnabled = false,
            ),
        )
    }

    @Test
    fun `click through jump fails compliance`() {
        assertFalse(
            SplashAdPolicy.isCompliant(
                adLabelShown = true,
                closeButtonShown = true,
                shakeJumpEnabled = false,
                clickThroughEnabled = true,
            ),
        )
    }
}
