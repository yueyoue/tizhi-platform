package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PaymentJsonTest {
    @Test
    fun `parse payment keeps status and fail reason`() {
        val payment = PaymentJson.parse(
            """
            {"id":"pay1","paymentNo":"PAY20261130001","orderId":"o1","orderNo":"T20261130001",
             "channel":"mock","tradeType":"APP","amountCents":7800,"status":"failed",
             "providerTradeNo":null,"failReason":"用户取消支付",
             "createdAt":"2026-11-30T14:00:00.000Z","paidAt":null}
            """.trimIndent(),
        )

        assertEquals("pay1", payment.id)
        assertEquals(7800, payment.amountCents)
        assertEquals("failed", payment.status)
        assertEquals("用户取消支付", payment.failReason)
        assertNull(payment.paidAt)
    }

    @Test
    fun `create body carries no amount`() {
        val body = PaymentBody.create("o1")

        assertEquals("""{"orderId":"o1","tradeType":"APP"}""", body)
        assertFalse(body.contains("amount", ignoreCase = true))
    }

    @Test
    fun `mock result body maps success and fail`() {
        assertEquals("""{"result":"success"}""", PaymentBody.mockResult(true, null))
        assertTrue(PaymentBody.mockResult(false, "用户取消支付").contains("\"result\":\"fail\""))
        assertTrue(PaymentBody.mockResult(false, "用户取消支付").contains("\"reason\":\"用户取消支付\""))
    }

    @Test
    fun `mock result path is stable`() {
        assertEquals("/v1/payments/pay1/mock-result", PaymentQuery.mockResult("pay1"))
    }
}
