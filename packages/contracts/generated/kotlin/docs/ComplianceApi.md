# ComplianceApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**complianceControllerCheck**](ComplianceApi.md#complianceControllerCheck) | **POST** /v1/compliance/check | 内容合规预检（命中即拦截；命中写命中记录，不存原文） |
| [**complianceControllerCheckCsReply**](ComplianceApi.md#complianceControllerCheckCsReply) | **POST** /v1/compliance/cs-reply | 客服话术预检（命中即拒；cs_reply 场景统一留痕） |


<a id="complianceControllerCheck"></a>
# **complianceControllerCheck**
> ComplianceCheckResultDto complianceControllerCheck(complianceCheckRequestDto)

内容合规预检（命中即拦截；命中写命中记录，不存原文）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ComplianceApi()
val complianceCheckRequestDto : ComplianceCheckRequestDto =  // ComplianceCheckRequestDto | 
try {
    val result : ComplianceCheckResultDto = apiInstance.complianceControllerCheck(complianceCheckRequestDto)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ComplianceApi#complianceControllerCheck")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ComplianceApi#complianceControllerCheck")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **complianceCheckRequestDto** | [**ComplianceCheckRequestDto**](ComplianceCheckRequestDto.md)|  | |

### Return type

[**ComplianceCheckResultDto**](ComplianceCheckResultDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

<a id="complianceControllerCheckCsReply"></a>
# **complianceControllerCheckCsReply**
> ComplianceCheckResultDto complianceControllerCheckCsReply(csReplyCheckRequestDto)

客服话术预检（命中即拒；cs_reply 场景统一留痕）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ComplianceApi()
val csReplyCheckRequestDto : CsReplyCheckRequestDto =  // CsReplyCheckRequestDto | 
try {
    val result : ComplianceCheckResultDto = apiInstance.complianceControllerCheckCsReply(csReplyCheckRequestDto)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ComplianceApi#complianceControllerCheckCsReply")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ComplianceApi#complianceControllerCheckCsReply")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **csReplyCheckRequestDto** | [**CsReplyCheckRequestDto**](CsReplyCheckRequestDto.md)|  | |

### Return type

[**ComplianceCheckResultDto**](ComplianceCheckResultDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

