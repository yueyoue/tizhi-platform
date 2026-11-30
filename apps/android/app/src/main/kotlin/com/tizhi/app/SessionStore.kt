package com.tizhi.app

import android.content.Context
import com.tizhi.core.network.AuthTokens
import java.util.UUID

/**
 * 演示阶段的会话存储：SharedPreferences 只放令牌与设备号，不放手机号之外的个人信息。
 *
 * 生产接入真实短信登录后应改为加密存储（EncryptedSharedPreferences），届时替换本类实现。
 */
class SessionStore(context: Context) {
    private val prefs = context.getSharedPreferences("demo_session", Context.MODE_PRIVATE)

    fun accessToken(): String? = prefs.getString(KEY_ACCESS_TOKEN, null)

    fun save(tokens: AuthTokens) {
        prefs.edit()
            .putString(KEY_ACCESS_TOKEN, tokens.accessToken)
            .putString(KEY_REFRESH_TOKEN, tokens.refreshToken)
            .putString(KEY_USER_ID, tokens.userId)
            .apply()
    }

    /** 设备号：首次生成后固定，用于演示登录的幂等与登录审计 */
    fun deviceId(): String {
        val existing = prefs.getString(KEY_DEVICE_ID, null)
        if (!existing.isNullOrBlank()) return existing
        val created = UUID.randomUUID().toString()
        prefs.edit().putString(KEY_DEVICE_ID, created).apply()
        return created
    }

    private companion object {
        const val KEY_ACCESS_TOKEN = "access_token"
        const val KEY_REFRESH_TOKEN = "refresh_token"
        const val KEY_USER_ID = "user_id"
        const val KEY_DEVICE_ID = "device_id"
    }
}
