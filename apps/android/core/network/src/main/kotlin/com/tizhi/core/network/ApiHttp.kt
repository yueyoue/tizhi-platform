package com.tizhi.core.network

import com.tizhi.core.common.ClientType
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/**
 * 极简 HTTP 客户端（T3.11 D3）：`HttpURLConnection` + 统一头 + 统一错误体。
 *
 * 为什么不用第三方库：工程当前只有协程依赖，demo 优先少引依赖；
 * 调用方负责切到 IO 线程（[HttpAuthApi] / [HttpStorefrontApi] 已用 `Dispatchers.IO`）。
 */
class ApiHttp(
    private val baseUrl: String,
    private val tokenProvider: AccessTokenProvider,
    private val clientType: ClientType = ClientType.DEFAULT,
    private val connectTimeoutMs: Int = 5_000,
    private val readTimeoutMs: Int = 8_000,
) {
    fun getJson(path: String): String = execute("GET", path, null)

    fun postJson(path: String, body: String): String = execute("POST", path, body)

    fun putJson(path: String, body: String): String = execute("PUT", path, body)

    fun deleteJson(path: String): String = execute("DELETE", path, null)

    private fun execute(method: String, path: String, body: String?): String {
        val connection = (URL(baseUrl.trimEnd('/') + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = connectTimeoutMs
            readTimeout = readTimeoutMs
            setRequestProperty("Accept", "application/json")
            setRequestProperty("x-client", clientType.value)
            tokenProvider.accessToken()?.takeIf { token -> token.isNotBlank() }?.let { token ->
                setRequestProperty("Authorization", "Bearer $token")
            }
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
        }
        try {
            if (body != null) {
                connection.outputStream.use { stream -> stream.write(body.toByteArray(Charsets.UTF_8)) }
            }
            val status = connection.responseCode
            val text = readBody(connection, status)
            if (status !in 200..299) {
                throw ApiException(status, HttpJson.errorCode(text), HttpJson.errorMessage(text, status))
            }
            return text
        } catch (error: IOException) {
            throw ApiException(0, "NETWORK_ERROR", "网络连接失败：${error.message ?: "请检查网络或服务地址"}", error)
        } finally {
            connection.disconnect()
        }
    }

    private fun readBody(connection: HttpURLConnection, status: Int): String {
        val stream = if (status in 200..299) connection.inputStream else connection.errorStream
        return stream?.bufferedReader(Charsets.UTF_8)?.use { reader -> reader.readText() } ?: ""
    }
}
