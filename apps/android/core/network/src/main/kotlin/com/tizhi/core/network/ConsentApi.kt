package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * 服务端同意留痕（T1.3）：首启本地同意后，登录成功再把 privacy_policy 版本提交服务端。
 * 健康数据必须单独同意，不得与隐私政策同批提交（服务层会 400），因此这里只提交一项。
 */
interface ConsentApi {
    suspend fun grantPrivacyPolicy(version: String)
}

class HttpConsentApi(private val http: ApiHttp) : ConsentApi {
    override suspend fun grantPrivacyPolicy(version: String) {
        withContext(Dispatchers.IO) {
            http.postJson(ConsentQuery.GRANT_PATH, ConsentBody.privacyPolicy(version))
        }
    }
}

object ConsentQuery {
    const val GRANT_PATH: String = "/v1/consents/grant"
}

object ConsentBody {
    /** 只提交隐私政策一项；version 为客户端实际展示并同意的版本（服务端校验是否当前生效） */
    fun privacyPolicy(version: String): String =
        """{"items":[{"code":"privacy_policy","version":"$version"}]}"""
}
