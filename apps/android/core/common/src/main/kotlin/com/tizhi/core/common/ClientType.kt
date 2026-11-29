package com.tizhi.core.common

/** 客户端端类型（与 API `x-client` 对齐，小程序预留 §2.5-4） */
enum class ClientType(val value: String) {
    ANDROID("android"),
    WXMINI("wxmini"),
    WEB("web");

    companion object {
        val DEFAULT: ClientType = ANDROID
    }
}
