package com.tizhi.core.network

/**
 * 统一 API 异常：HTTP 非 2xx 或网络失败时抛出。
 *
 * status=0 表示网络层失败（连接/超时），其余为服务端状态码；code 取错误体 `code` 字段。
 */
class ApiException(
    val status: Int,
    val code: String,
    override val message: String,
    cause: Throwable? = null,
) : RuntimeException(message, cause)
