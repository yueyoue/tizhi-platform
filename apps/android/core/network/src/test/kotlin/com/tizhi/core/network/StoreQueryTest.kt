package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Test

class StoreQueryTest {
    @Test
    fun `products encodes chinese keyword`() {
        val query = StoreQuery.products(categoryId = null, keyword = "山药 粉", limit = 10, offset = 20)

        assertEquals("/v1/products?keyword=%E5%B1%B1%E8%8D%AF+%E7%B2%89&limit=10&offset=20", query)
    }

    @Test
    fun `products skips blank filters and keeps category`() {
        val query = StoreQuery.products(categoryId = "c1", keyword = "  ", limit = 20, offset = 0)

        assertEquals("/v1/products?categoryId=c1&limit=20&offset=0", query)
    }

    @Test
    fun `product path encodes id`() {
        assertEquals("/v1/products/p1", StoreQuery.product("p1"))
    }

    @Test
    fun `categories path is stable`() {
        assertEquals("/v1/categories", StoreQuery.CATEGORIES_PATH)
    }
}
