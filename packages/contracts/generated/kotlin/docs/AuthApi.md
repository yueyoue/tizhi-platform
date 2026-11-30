# AuthApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**authControllerDemoLogin**](AuthApi.md#authControllerDemoLogin) | **POST** /v1/auth/demo-login | 演示账号直达登录（免短信；仅 DEMO_LOGIN_ENABLED&#x3D;true 时可用，生产禁用） |
| [**authControllerLogout**](AuthApi.md#authControllerLogout) | **POST** /v1/auth/logout | 登出：撤销会话，旧 access / refresh 一律失效 |
| [**authControllerMe**](AuthApi.md#authControllerMe) | **GET** /v1/auth/me | 当前登录用户（演示 access 校验；撤销后旧 token 失效） |
| [**authControllerRefresh**](AuthApi.md#authControllerRefresh) | **POST** /v1/auth/token/refresh | 刷新令牌（设备绑定；refresh 轮换） |
| [**authControllerSendSms**](AuthApi.md#authControllerSendSms) | **POST** /v1/auth/sms/send | 发送登录验证码（60s 频控 + 单日上限） |
| [**authControllerSmsLogin**](AuthApi.md#authControllerSmsLogin) | **POST** /v1/auth/sms/login | 短信验证码登录（AuthProvider.verify(凭证) → userId + 会话令牌） |


<a id="authControllerDemoLogin"></a>
# **authControllerDemoLogin**
> SmsLoginResponseDto authControllerDemoLogin()

演示账号直达登录（免短信；仅 DEMO_LOGIN_ENABLED&#x3D;true 时可用，生产禁用）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AuthApi()
try {
    val result : SmsLoginResponseDto = apiInstance.authControllerDemoLogin()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AuthApi#authControllerDemoLogin")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AuthApi#authControllerDemoLogin")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**SmsLoginResponseDto**](SmsLoginResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="authControllerLogout"></a>
# **authControllerLogout**
> LogoutResponseDto authControllerLogout()

登出：撤销会话，旧 access / refresh 一律失效

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AuthApi()
try {
    val result : LogoutResponseDto = apiInstance.authControllerLogout()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AuthApi#authControllerLogout")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AuthApi#authControllerLogout")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**LogoutResponseDto**](LogoutResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="authControllerMe"></a>
# **authControllerMe**
> MeResponseDto authControllerMe()

当前登录用户（演示 access 校验；撤销后旧 token 失效）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AuthApi()
try {
    val result : MeResponseDto = apiInstance.authControllerMe()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AuthApi#authControllerMe")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AuthApi#authControllerMe")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**MeResponseDto**](MeResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="authControllerRefresh"></a>
# **authControllerRefresh**
> TokenPairDto authControllerRefresh()

刷新令牌（设备绑定；refresh 轮换）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AuthApi()
try {
    val result : TokenPairDto = apiInstance.authControllerRefresh()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AuthApi#authControllerRefresh")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AuthApi#authControllerRefresh")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**TokenPairDto**](TokenPairDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="authControllerSendSms"></a>
# **authControllerSendSms**
> SendSmsResponseDto authControllerSendSms()

发送登录验证码（60s 频控 + 单日上限）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AuthApi()
try {
    val result : SendSmsResponseDto = apiInstance.authControllerSendSms()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AuthApi#authControllerSendSms")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AuthApi#authControllerSendSms")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**SendSmsResponseDto**](SendSmsResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="authControllerSmsLogin"></a>
# **authControllerSmsLogin**
> SmsLoginResponseDto authControllerSmsLogin()

短信验证码登录（AuthProvider.verify(凭证) → userId + 会话令牌）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AuthApi()
try {
    val result : SmsLoginResponseDto = apiInstance.authControllerSmsLogin()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AuthApi#authControllerSmsLogin")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AuthApi#authControllerSmsLogin")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**SmsLoginResponseDto**](SmsLoginResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

