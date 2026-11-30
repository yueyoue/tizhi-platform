package com.tizhi.core.network

/** 访问令牌提供者（app 模块用 SharedPreferences 实现；测试可传固定值） */
fun interface AccessTokenProvider {
    fun accessToken(): String?
}
