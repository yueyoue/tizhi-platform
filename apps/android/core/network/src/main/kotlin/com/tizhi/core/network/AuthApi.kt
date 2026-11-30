package com.tizhi.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** 登录态（演示登录与短信登录共用同一套令牌形态） */
data class AuthTokens(
    val userId: String,
    val accessToken: String,
    val refreshToken: String,
    val expiresIn: Int,
)

/**
 * 认证接口（D3/B0）：当前只做演示账号直达，短信登录后续再接。
 * 演示登录需服务端 `DEMO_LOGIN_ENABLED=true`，关闭时接口返回 404。
 */
interface AuthApi {
    suspend fun demoLogin(phone: String, deviceId: String): AuthTokens
}

class HttpAuthApi(private val http: ApiHttp) : AuthApi {
    override suspend fun demoLogin(phone: String, deviceId: String): AuthTokens =
        withContext(Dispatchers.IO) {
            val body = buildJsonObject {
                put("phone", phone)
                put("deviceId", deviceId)
            }.toString()
            AuthJson.parseTokens(http.postJson("/v1/auth/demo-login", body))
        }
}

object AuthJson {
    fun parseTokens(text: String): AuthTokens {
        val obj = HttpJson.parseObject(text)
        return AuthTokens(
            userId = HttpJson.string(obj, "userId")
                ?: throw IllegalStateException("登录响应缺少 userId"),
            accessToken = HttpJson.string(obj, "accessToken")
                ?: throw IllegalStateException("登录响应缺少 accessToken"),
            refreshToken = HttpJson.string(obj, "refreshToken") ?: "",
            expiresIn = HttpJson.int(obj, "expiresIn") ?: 0,
        )
    }
}
