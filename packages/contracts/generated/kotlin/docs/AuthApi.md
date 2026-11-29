# AuthApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**authControllerSendSms**](AuthApi.md#authControllerSendSms) | **POST** /v1/auth/sms/send | 发送登录验证码（60s 频控 + 单日上限） |
| [**authControllerSmsLogin**](AuthApi.md#authControllerSmsLogin) | **POST** /v1/auth/sms/login | 短信验证码登录（AuthProvider.verify(凭证) → userId） |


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

短信验证码登录（AuthProvider.verify(凭证) → userId）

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

