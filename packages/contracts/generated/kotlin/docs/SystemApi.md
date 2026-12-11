# SystemApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**healthControllerCheck**](SystemApi.md#healthControllerCheck) | **GET** /v1/health | 健康检查 |
| [**privacyPolicyControllerGet**](SystemApi.md#privacyPolicyControllerGet) | **GET** /v1/site/privacy-policy | 隐私政策页与 SDK 清单（公开只读） |
| [**qualificationsControllerGet**](SystemApi.md#qualificationsControllerGet) | **GET** /v1/site/qualifications | 关于页资质公示（营业执照/食品经营许可/ICP/APP 备案/模型登记） |


<a id="healthControllerCheck"></a>
# **healthControllerCheck**
> HealthResponseDto healthControllerCheck()

健康检查

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SystemApi()
try {
    val result : HealthResponseDto = apiInstance.healthControllerCheck()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SystemApi#healthControllerCheck")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SystemApi#healthControllerCheck")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**HealthResponseDto**](HealthResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="privacyPolicyControllerGet"></a>
# **privacyPolicyControllerGet**
> PrivacyPolicyResponseDto privacyPolicyControllerGet()

隐私政策页与 SDK 清单（公开只读）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SystemApi()
try {
    val result : PrivacyPolicyResponseDto = apiInstance.privacyPolicyControllerGet()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SystemApi#privacyPolicyControllerGet")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SystemApi#privacyPolicyControllerGet")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**PrivacyPolicyResponseDto**](PrivacyPolicyResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="qualificationsControllerGet"></a>
# **qualificationsControllerGet**
> QualificationsResponseDto qualificationsControllerGet()

关于页资质公示（营业执照/食品经营许可/ICP/APP 备案/模型登记）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SystemApi()
try {
    val result : QualificationsResponseDto = apiInstance.qualificationsControllerGet()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SystemApi#qualificationsControllerGet")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SystemApi#qualificationsControllerGet")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**QualificationsResponseDto**](QualificationsResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

