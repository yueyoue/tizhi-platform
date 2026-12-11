package com.tizhi.app

import android.content.Context
import com.tizhi.core.common.PrivacyPolicyVersion

/**
 * 首启隐私政策同意的本地门闩（A9）。
 *
 * 只读本地 SharedPreferences：同意前不发起任何网络请求，也不生成/上报设备标识。
 * 真正的服务端同意留痕在登录成功后由 ConsentApi 提交；本地版本与服务端协议版本对齐。
 */
class PrivacyConsentStore(context: Context) {
    private val prefs = context.getSharedPreferences("privacy_consent", Context.MODE_PRIVATE)

    fun agreedVersion(): String? = prefs.getString(KEY_VERSION, null)

    fun agree(version: String = PrivacyPolicyVersion.CURRENT) {
        prefs.edit().putString(KEY_VERSION, version).apply()
    }

    private companion object {
        const val KEY_VERSION: String = "version"
    }
}
