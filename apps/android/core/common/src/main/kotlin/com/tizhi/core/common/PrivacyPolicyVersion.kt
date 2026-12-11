package com.tizhi.core.common

/**
 * 客户端内置的隐私政策版本（与服务端 `privacy_policy@1.0.0` 及 seed 对齐）。
 *
 * 首启同意必须发生在任何网络请求之前，因此客户端需要内置一个版本用于本地判定与留痕提交；
 * 政策升版时服务端新增 agreement_version，客户端同步修改本常量，旧版本同意自动失效并重新弹窗。
 */
object PrivacyPolicyVersion {
    const val CURRENT: String = "1.0.0"
}

/** 首启同意判定：未同意或同意的是旧版本都必须重新弹窗（T1.3 协议只增不改） */
object PrivacyConsentGate {
    fun requiresConsent(
        agreedVersion: String?,
        currentVersion: String = PrivacyPolicyVersion.CURRENT,
    ): Boolean = agreedVersion != currentVersion
}
