package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.jsonObject

data class PrivacySection(
    val heading: String,
    val body: String,
)

data class PrivacyCollectedItem(
    val category: String,
    val fields: String,
    val purpose: String,
    val necessity: String,
    val retention: String,
)

data class PrivacySdk(
    val name: String,
    val provider: String,
    val purpose: String,
    val fields: String,
    val note: String,
)

data class PrivacyRight(
    val title: String,
    val description: String,
)

data class PrivacyPolicy(
    val version: String,
    val effectiveAt: String,
    val title: String,
    val intro: String,
    val sections: List<PrivacySection>,
    val collectedItems: List<PrivacyCollectedItem>,
    val sdkStatement: String,
    val sdks: List<PrivacySdk>,
    val rights: List<PrivacyRight>,
    val contact: String,
    val disclaimer: String,
)

/**
 * 隐私政策与 SDK 清单（T5.4）：`GET /v1/site/privacy-policy`，公开只读。
 * 文案与清单由服务端单一数据源返回，客户端不自行拼接或改写采集范围。
 */
interface PrivacyPolicyApi {
    suspend fun privacyPolicy(): PrivacyPolicy
}

class HttpPrivacyPolicyApi(private val http: ApiHttp) : PrivacyPolicyApi {
    override suspend fun privacyPolicy(): PrivacyPolicy = withContext(Dispatchers.IO) {
        PrivacyPolicyJson.parse(http.getJson(PrivacyPolicyQuery.PATH))
    }
}

object PrivacyPolicyQuery {
    const val PATH: String = "/v1/site/privacy-policy"
}

object PrivacyPolicyJson {
    fun parse(text: String): PrivacyPolicy {
        val root = HttpJson.parseObject(text)
        val sections = HttpJson.array(root, "sections").map { element ->
            val obj = element.jsonObject
            PrivacySection(
                heading = HttpJson.text(obj, "heading"),
                body = HttpJson.text(obj, "body"),
            )
        }
        val collectedItems = HttpJson.array(root, "collectedItems").map { element ->
            val obj = element.jsonObject
            PrivacyCollectedItem(
                category = HttpJson.text(obj, "category"),
                fields = HttpJson.text(obj, "fields"),
                purpose = HttpJson.text(obj, "purpose"),
                necessity = HttpJson.text(obj, "necessity"),
                retention = HttpJson.text(obj, "retention"),
            )
        }
        val sdks = HttpJson.array(root, "sdks").map { element ->
            val obj = element.jsonObject
            PrivacySdk(
                name = HttpJson.text(obj, "name"),
                provider = HttpJson.text(obj, "provider"),
                purpose = HttpJson.text(obj, "purpose"),
                fields = HttpJson.text(obj, "fields"),
                note = HttpJson.text(obj, "note"),
            )
        }
        val rights = HttpJson.array(root, "rights").map { element ->
            val obj = element.jsonObject
            PrivacyRight(
                title = HttpJson.text(obj, "title"),
                description = HttpJson.text(obj, "description"),
            )
        }
        return PrivacyPolicy(
            version = HttpJson.text(root, "version"),
            effectiveAt = HttpJson.text(root, "effectiveAt"),
            title = HttpJson.text(root, "title"),
            intro = HttpJson.text(root, "intro"),
            sections = sections,
            collectedItems = collectedItems,
            sdkStatement = HttpJson.text(root, "sdkStatement"),
            sdks = sdks,
            rights = rights,
            contact = HttpJson.text(root, "contact"),
            disclaimer = HttpJson.text(root, "disclaimer"),
        )
    }
}
