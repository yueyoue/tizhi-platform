# ConsentApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**consentControllerAgreements**](ConsentApi.md#consentControllerAgreements) | **GET** /v1/consents/agreements | 当前生效协议清单（首启弹窗用；公开接口） |
| [**consentControllerGrant**](ConsentApi.md#consentControllerGrant) | **POST** /v1/consents/grant | 授予同意（健康数据必须单独提交，不得与其他协议打包） |
| [**consentControllerRevoke**](ConsentApi.md#consentControllerRevoke) | **POST** /v1/consents/revoke | 撤回同意（只置撤回时间，历史留痕不删除） |
| [**consentControllerStatus**](ConsentApi.md#consentControllerStatus) | **GET** /v1/consents/status | 当前用户各协议的同意状态 |


<a id="consentControllerAgreements"></a>
# **consentControllerAgreements**
> AgreementsResponseDto consentControllerAgreements()

当前生效协议清单（首启弹窗用；公开接口）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ConsentApi()
try {
    val result : AgreementsResponseDto = apiInstance.consentControllerAgreements()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ConsentApi#consentControllerAgreements")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ConsentApi#consentControllerAgreements")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AgreementsResponseDto**](AgreementsResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="consentControllerGrant"></a>
# **consentControllerGrant**
> ConsentStatusResponseDto consentControllerGrant()

授予同意（健康数据必须单独提交，不得与其他协议打包）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ConsentApi()
try {
    val result : ConsentStatusResponseDto = apiInstance.consentControllerGrant()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ConsentApi#consentControllerGrant")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ConsentApi#consentControllerGrant")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ConsentStatusResponseDto**](ConsentStatusResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="consentControllerRevoke"></a>
# **consentControllerRevoke**
> RevokeConsentResponseDto consentControllerRevoke()

撤回同意（只置撤回时间，历史留痕不删除）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ConsentApi()
try {
    val result : RevokeConsentResponseDto = apiInstance.consentControllerRevoke()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ConsentApi#consentControllerRevoke")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ConsentApi#consentControllerRevoke")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**RevokeConsentResponseDto**](RevokeConsentResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="consentControllerStatus"></a>
# **consentControllerStatus**
> ConsentStatusResponseDto consentControllerStatus()

当前用户各协议的同意状态

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ConsentApi()
try {
    val result : ConsentStatusResponseDto = apiInstance.consentControllerStatus()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ConsentApi#consentControllerStatus")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ConsentApi#consentControllerStatus")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ConsentStatusResponseDto**](ConsentStatusResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

