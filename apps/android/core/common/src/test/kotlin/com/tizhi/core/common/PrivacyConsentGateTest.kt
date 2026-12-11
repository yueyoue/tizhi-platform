package com.tizhi.core.common

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PrivacyConsentGateTest {
    @Test
    fun `first launch without consent requires gate`() {
        assertTrue(PrivacyConsentGate.requiresConsent(null))
        assertTrue(PrivacyConsentGate.requiresConsent(""))
    }

    @Test
    fun `current version consent skips gate`() {
        assertFalse(PrivacyConsentGate.requiresConsent(PrivacyPolicyVersion.CURRENT))
    }

    @Test
    fun `outdated version consent requires gate again`() {
        assertTrue(PrivacyConsentGate.requiresConsent("0.9.0"))
    }
}
