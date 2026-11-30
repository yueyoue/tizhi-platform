package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class OrderJsonTest {
    @Test
    fun `parse preview keeps server amounts`() {
        val preview = OrderJson.parsePreview(
            """
            {"seller":"平台自营","items":[
              {"skuId":"s1","productId":"p1","productTitle":"小米山药粉","spec":"300g/袋",
               "unitPriceCents":3900,"quantity":2,"subtotalCents":7800}
            ],"totalAmountCents":7800}
            """.trimIndent(),
        )

        assertEquals("平台自营", preview.seller)
        assertEquals(7800, preview.totalAmountCents)
        assertEquals(3900, preview.items.first().unitPriceCents)
        assertEquals(2, preview.items.first().quantity)
    }

    @Test
    fun `parse order keeps snapshots and receiver`() {
        val order = OrderJson.parseOrder(
            """
            {"id":"o1","orderNo":"T20261130001","status":"pending_payment","totalAmountCents":7800,
             "receiverName":"张三","receiverPhone":"13900000000","receiverAddress":"杭州市西湖区文三路 100 号",
             "items":[{"productTitle":"小米山药粉","spec":"300g/袋","unitPriceCents":3900,"quantity":2,
                       "subtotalCents":7800}],
             "createdAt":"2026-11-30T14:00:00.000Z","paidAt":null}
            """.trimIndent(),
        )

        assertEquals("o1", order.id)
        assertEquals("pending_payment", order.status)
        assertEquals(7800, order.totalAmountCents)
        assertEquals("张三", order.receiverName)
        assertEquals(7800, order.items.first().subtotalCents)
        assertNull(order.paidAt)
    }

    @Test
    fun `create body never carries amount and keeps idempotency key`() {
        val body = OrderBody.create(
            CreateOrderRequest(
                receiverName = "张三",
                receiverPhone = "13900000000",
                receiverAddress = "杭州市西湖区文三路 100 号",
                remark = "放门口",
                idempotencyKey = "idem-12345678",
            ),
        )

        assertTrue(body.contains("\"idempotencyKey\":\"idem-12345678\""))
        assertTrue(body.contains("\"receiverPhone\":\"13900000000\""))
        assertFalse(body.contains("amount", ignoreCase = true))
        assertFalse(body.contains("price", ignoreCase = true))
        assertFalse(body.contains("\"items\""))
    }

    @Test
    fun `preview body is empty when lines omitted`() {
        assertEquals("{}", OrderBody.preview(null))
        assertEquals("{}", OrderBody.preview(emptyList()))
    }

    @Test
    fun `preview body lists lines when given`() {
        val body = OrderBody.preview(listOf(OrderLine("s1", 2)))

        assertTrue(body.contains("\"skuId\":\"s1\""))
        assertTrue(body.contains("\"quantity\":2"))
        assertFalse(body.contains("amount", ignoreCase = true))
    }

    @Test
    fun `list query keeps paging`() {
        assertEquals("/v1/orders?limit=20&offset=0", OrderQuery.list(null, 20, 0))
        assertEquals("/v1/orders?status=paid&limit=10&offset=0", OrderQuery.list("paid", 10, 0))
    }
}
