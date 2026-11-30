package com.tizhi.core.network

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull

/** JSON 读取小工具：只解析 JsonElement，不依赖 @Serializable 代码生成 */
object HttpJson {
    private val json = Json { ignoreUnknownKeys = true }

    fun parseObject(text: String): JsonObject = json.parseToJsonElement(text).let { element ->
        element as? JsonObject ?: error("响应不是 JSON 对象")
    }

    fun string(obj: JsonObject?, key: String): String? =
        obj?.get(key)?.let { element -> (element as? JsonPrimitive)?.contentOrNull }

    fun int(obj: JsonObject?, key: String): Int? =
        obj?.get(key)?.let { element -> (element as? JsonPrimitive)?.intOrNull }

    fun text(obj: JsonObject?, key: String): String = string(obj, key).orEmpty()

    fun number(obj: JsonObject?, key: String): Int = int(obj, key) ?: 0

    fun objectOrNull(obj: JsonObject?, key: String): JsonObject? = obj?.get(key) as? JsonObject

    fun array(obj: JsonObject?, key: String): JsonArray =
        obj?.get(key)?.let { element -> element as? JsonArray } ?: JsonArray(emptyList())

    fun errorCode(text: String): String =
        runCatching { string(parseObject(text), "code") }.getOrNull() ?: "HTTP_ERROR"

    fun errorMessage(text: String, status: Int): String =
        runCatching { string(parseObject(text), "message") }.getOrNull() ?: "请求失败（$status）"
}
