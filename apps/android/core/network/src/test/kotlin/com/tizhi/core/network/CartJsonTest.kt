package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CartJsonTest {
    @Test
    fun `parse cart keeps invalid flags and summary`() {
        val cart = CartJson.parse(
            """
            {"items":[
              {"id":"c1","skuId":"s1","productId":"p1","productTitle":"小米山药粉","spec":"300g/袋",
               "priceCents":3900,"quantity":2,"stock":8,"valid":true,"invalidReason":null},
              {"id":"c2","skuId":"s2","productId":"p2","productTitle":"茯苓粉","spec":"200g/袋",
               "priceCents":2900,"quantity":3,"stock":1,"valid":false,"invalidReason":"insufficient_stock"}
            ],
            "summary":{"itemCount":2,"totalQuantity":2,"totalAmountCents":7800,"invalidCount":1}}
            """.trimIndent(),
        )

        assertEquals(2, cart.items.size)
        assertEquals(2, cart.summary.totalQuantity)
        assertEquals(7800, cart.summary.totalAmountCents)
        assertEquals(1, cart.summary.invalidCount)
        assertTrue(cart.items.first().valid)
        assertNull(cart.items.first().invalidReason)
        assertFalse(cart.items[1].valid)
        assertEquals("insufficient_stock", cart.items[1].invalidReason)
    }

    @Test
    fun `parse cart tolerates missing summary`() {
        val cart = CartJson.parse("""{"items":[]}""")

        assertTrue(cart.items.isEmpty())
        assertEquals(0, cart.summary.totalAmountCents)
    }

    @Test
    fun `add body only carries sku and quantity`() {
        val body = CartBody.add("s1", 2)

        assertEquals("""{"skuId":"s1","quantity":2}""", body)
    }

    @Test
    fun `item path encodes id`() {
        assertEquals("/v1/cart/items/c1", CartQuery.item("c1"))
        assertEquals("/v1/cart", CartQuery.CART_PATH)
    }
}
