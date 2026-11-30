package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import java.net.URLEncoder

/** 商品标签（7 类客观属性，功效词服务端已拒） */
data class StoreTag(val id: String, val name: String, val type: String)

/** 列表卡片数据：价格取启用 SKU 区间（分） */
data class StoreProductSummary(
    val id: String,
    val title: String,
    val sellingPoint: String?,
    val minPriceCents: Int,
    val maxPriceCents: Int,
    val imageUrl: String?,
    val categoryName: String?,
    val tags: List<StoreTag>,
)

data class StorePage(val items: List<StoreProductSummary>, val total: Int)

data class StoreSku(val id: String, val spec: String, val priceCents: Int, val stock: Int)

data class StoreProduct(
    val id: String,
    val title: String,
    val sellingPoint: String?,
    val detail: String,
    val attributes: Map<String, String>,
    val images: List<String>,
    val skus: List<StoreSku>,
    val tags: List<StoreTag>,
    val categoryName: String?,
)

data class StoreCategory(val id: String, val name: String, val parentId: String?)

/**
 * 前台商品接口（D1 已上线）：只返回上架且含启用 SKU 的商品，价格/库存由服务端给，
 * 客户端不做任何金额计算（S1）。
 */
interface StorefrontApi {
    suspend fun products(
        categoryId: String? = null,
        keyword: String? = null,
        limit: Int = 20,
        offset: Int = 0,
    ): StorePage

    suspend fun product(id: String): StoreProduct

    suspend fun categories(): List<StoreCategory>
}

class HttpStorefrontApi(private val http: ApiHttp) : StorefrontApi {
    override suspend fun products(
        categoryId: String?,
        keyword: String?,
        limit: Int,
        offset: Int,
    ): StorePage = withContext(Dispatchers.IO) {
        StorefrontJson.parsePage(http.getJson(StoreQuery.products(categoryId, keyword, limit, offset)))
    }

    override suspend fun product(id: String): StoreProduct = withContext(Dispatchers.IO) {
        StorefrontJson.parseProduct(http.getJson(StoreQuery.product(id)))
    }

    override suspend fun categories(): List<StoreCategory> = withContext(Dispatchers.IO) {
        StorefrontJson.parseCategories(http.getJson(StoreQuery.CATEGORIES_PATH))
    }
}

/** 查询串拼装（纯函数，便于单测；中文关键词按 UTF-8 百分号编码） */
object StoreQuery {
    fun products(categoryId: String?, keyword: String?, limit: Int, offset: Int): String {
        val parts = mutableListOf<String>()
        categoryId?.takeIf { value -> value.isNotBlank() }?.let { value ->
            parts.add("categoryId=${encode(value)}")
        }
        keyword?.takeIf { value -> value.isNotBlank() }?.let { value ->
            parts.add("keyword=${encode(value.trim())}")
        }
        parts.add("limit=$limit")
        parts.add("offset=$offset")
        return "/v1/products?" + parts.joinToString("&")
    }

    fun product(id: String): String = "/v1/products/${encode(id)}"

    const val CATEGORIES_PATH = "/v1/categories"

    fun encode(value: String): String = URLEncoder.encode(value, "UTF-8")
}

/** 前台接口 JSON → 展示模型（纯函数，便于单测） */
object StorefrontJson {
    fun parsePage(text: String): StorePage {
        val root = HttpJson.parseObject(text)
        val items = HttpJson.array(root, "items").map { element -> parseSummary(element.jsonObject) }
        return StorePage(items, HttpJson.int(root, "total") ?: items.size)
    }

    fun parseSummary(element: JsonObject): StoreProductSummary = StoreProductSummary(
        id = HttpJson.string(element, "id") ?: "",
        title = HttpJson.string(element, "title") ?: "",
        sellingPoint = HttpJson.string(element, "sellingPoint"),
        minPriceCents = HttpJson.int(element, "minPriceCents") ?: 0,
        maxPriceCents = HttpJson.int(element, "maxPriceCents") ?: 0,
        imageUrl = HttpJson.string(element, "imageUrl"),
        categoryName = HttpJson.string(element, "categoryName"),
        tags = parseTags(element["tags"] as? JsonArray),
    )

    fun parseProduct(text: String): StoreProduct {
        val element = HttpJson.parseObject(text)
        val attributes = HttpJson.objectOrNull(element, "attributes")?.entries?.mapNotNull { entry ->
            (entry.value as? JsonPrimitive)?.contentOrNull?.let { value -> entry.key to value }
        }?.toMap() ?: emptyMap()
        return StoreProduct(
            id = HttpJson.string(element, "id") ?: "",
            title = HttpJson.string(element, "title") ?: "",
            sellingPoint = HttpJson.string(element, "sellingPoint"),
            detail = HttpJson.string(element, "detail") ?: "",
            attributes = attributes,
            images = HttpJson.array(element, "images").mapNotNull { image ->
                HttpJson.string(image.jsonObject, "url")
            },
            skus = HttpJson.array(element, "skus").map { sku -> parseSku(sku.jsonObject) },
            tags = parseTags(element["tags"] as? JsonArray),
            categoryName = HttpJson.string(element, "categoryName"),
        )
    }

    fun parseCategories(text: String): List<StoreCategory> =
        HttpJson.array(HttpJson.parseObject(text), "items").map { element ->
            val obj = element.jsonObject
            StoreCategory(
                id = HttpJson.string(obj, "id") ?: "",
                name = HttpJson.string(obj, "name") ?: "",
                parentId = HttpJson.string(obj, "parentId"),
            )
        }

    private fun parseSku(element: JsonObject): StoreSku = StoreSku(
        id = HttpJson.string(element, "id") ?: "",
        spec = HttpJson.string(element, "spec") ?: "",
        priceCents = HttpJson.int(element, "priceCents") ?: 0,
        stock = HttpJson.int(element, "stock") ?: 0,
    )

    private fun parseTags(array: JsonArray?): List<StoreTag> = array?.mapNotNull { element ->
        val obj = element as? JsonObject ?: return@mapNotNull null
        val name = HttpJson.string(obj, "name") ?: return@mapNotNull null
        StoreTag(
            id = HttpJson.string(obj, "id") ?: "",
            name = name,
            type = HttpJson.string(obj, "type") ?: "",
        )
    } ?: emptyList()
}
