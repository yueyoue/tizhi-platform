package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class StorefrontJsonTest {
    @Test
    fun `parse page keeps price range and tags`() {
        val page = StorefrontJson.parsePage(
            """
            {"items":[{"id":"p1","title":"小米山药粉","sellingPoint":"温和好吸收","minPriceCents":3900,
            "maxPriceCents":7800,"imageUrl":"https://cdn/x.jpg","categoryName":"谷物",
            "tags":[{"id":"t1","name":"低糖","type":"sugar"}]}],"total":3}
            """.trimIndent(),
        )

        assertEquals(3, page.total)
        assertEquals(1, page.items.size)
        val item = page.items.first()
        assertEquals(3900, item.minPriceCents)
        assertEquals(7800, item.maxPriceCents)
        assertEquals("低糖", item.tags.first().name)
        assertEquals("谷物", item.categoryName)
    }

    @Test
    fun `parse page tolerates missing tags and total`() {
        val page = StorefrontJson.parsePage("""{"items":[{"id":"p2","title":"茯苓粉"}]}""")

        assertEquals(1, page.total)
        assertTrue(page.items.first().tags.isEmpty())
        assertNull(page.items.first().sellingPoint)
        assertEquals(0, page.items.first().minPriceCents)
    }

    @Test
    fun `parse product maps skus attributes and images`() {
        val product = StorefrontJson.parseProduct(
            """
            {"id":"p1","title":"小米山药粉","sellingPoint":"温和好吸收","detail":"冲调即饮",
            "attributes":{"净含量":"300g","产地":"河南"},
            "images":[{"url":"https://cdn/1.jpg"},{"url":"https://cdn/2.jpg"}],
            "skus":[{"id":"s1","spec":"300g/袋","priceCents":3900,"stock":8}],
            "tags":[{"id":"t1","name":"低糖","type":"sugar"}],"categoryName":"谷物"}
            """.trimIndent(),
        )

        assertEquals("p1", product.id)
        assertEquals("冲调即饮", product.detail)
        assertEquals("300g", product.attributes["净含量"])
        assertEquals(2, product.images.size)
        assertEquals(3900, product.skus.first().priceCents)
        assertEquals(8, product.skus.first().stock)
        assertEquals("s1", product.skus.first().id)
    }

    @Test
    fun `parse categories keeps parent link`() {
        val categories = StorefrontJson.parseCategories(
            """{"items":[{"id":"c1","name":"谷物","parentId":null},{"id":"c2","name":"杂粮","parentId":"c1"}]}""",
        )

        assertEquals(2, categories.size)
        assertNull(categories.first().parentId)
        assertEquals("c1", categories[1].parentId)
    }
}
