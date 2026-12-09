package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.jsonObject

data class QualificationDoc(
    val key: String,
    val title: String,
    val number: String,
    val image: String,
    val note: String,
)

data class ModelRegistration(
    val modelName: String,
    val filingNo: String,
    val registrationNo: String,
    val note: String,
)

data class Qualifications(
    val docs: List<QualificationDoc>,
    val modelRegistration: ModelRegistration,
    val standard: String,
    val disclaimer: String,
)

/**
 * 关于页资质公示（T5.3）：`GET /v1/site/qualifications`，公开只读。
 * 五类资质由服务端单一数据源返回，客户端只做解析与展示，不拼接或伪造证照信息。
 */
interface QualificationsApi {
    suspend fun qualifications(): Qualifications
}

class HttpQualificationsApi(private val http: ApiHttp) : QualificationsApi {
    override suspend fun qualifications(): Qualifications = withContext(Dispatchers.IO) {
        QualificationsJson.parse(http.getJson(QualificationsQuery.PATH))
    }
}

object QualificationsQuery {
    const val PATH: String = "/v1/site/qualifications"
}

object QualificationsJson {
    fun parse(text: String): Qualifications {
        val root = HttpJson.parseObject(text)
        val docs = HttpJson.array(root, "docs").map { element ->
            val obj = element.jsonObject
            QualificationDoc(
                key = HttpJson.text(obj, "key"),
                title = HttpJson.text(obj, "title"),
                number = HttpJson.text(obj, "number"),
                image = HttpJson.text(obj, "image"),
                note = HttpJson.text(obj, "note"),
            )
        }
        val modelObj = HttpJson.objectOrNull(root, "modelRegistration")
            ?: error("资质公示响应缺少 modelRegistration")
        return Qualifications(
            docs = docs,
            modelRegistration = ModelRegistration(
                modelName = HttpJson.text(modelObj, "modelName"),
                filingNo = HttpJson.text(modelObj, "filingNo"),
                registrationNo = HttpJson.text(modelObj, "registrationNo"),
                note = HttpJson.text(modelObj, "note"),
            ),
            standard = HttpJson.text(root, "standard"),
            disclaimer = HttpJson.text(root, "disclaimer"),
        )
    }
}
