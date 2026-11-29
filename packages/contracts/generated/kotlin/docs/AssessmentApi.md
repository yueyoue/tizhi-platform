# AssessmentApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**assessmentControllerCreate**](AssessmentApi.md#assessmentControllerCreate) | **POST** /v1/assessments | 创建评测会话（锁定当前量表版本） |
| [**assessmentControllerDetail**](AssessmentApi.md#assessmentControllerDetail) | **GET** /v1/assessments/{id} | 会话详情（含已作答与进度） |
| [**assessmentControllerResult**](AssessmentApi.md#assessmentControllerResult) | **GET** /v1/assessments/{id}/result | 读取已冻结的判定结果（未提交 404） |
| [**assessmentControllerSaveAnswers**](AssessmentApi.md#assessmentControllerSaveAnswers) | **PUT** /v1/assessments/{id}/answers | 分屏保存作答（按题序合并；已提交 409） |
| [**assessmentControllerSubmit**](AssessmentApi.md#assessmentControllerSubmit) | **POST** /v1/assessments/{id}/submit | 提交并判定（缺项 400；重复提交返回同一结果） |


<a id="assessmentControllerCreate"></a>
# **assessmentControllerCreate**
> AssessmentSessionDto assessmentControllerCreate()

创建评测会话（锁定当前量表版本）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AssessmentApi()
try {
    val result : AssessmentSessionDto = apiInstance.assessmentControllerCreate()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AssessmentApi#assessmentControllerCreate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AssessmentApi#assessmentControllerCreate")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AssessmentSessionDto**](AssessmentSessionDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="assessmentControllerDetail"></a>
# **assessmentControllerDetail**
> AssessmentSessionDto assessmentControllerDetail(id)

会话详情（含已作答与进度）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AssessmentApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AssessmentSessionDto = apiInstance.assessmentControllerDetail(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AssessmentApi#assessmentControllerDetail")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AssessmentApi#assessmentControllerDetail")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AssessmentSessionDto**](AssessmentSessionDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="assessmentControllerResult"></a>
# **assessmentControllerResult**
> AssessmentResultDto assessmentControllerResult(id)

读取已冻结的判定结果（未提交 404）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AssessmentApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AssessmentResultDto = apiInstance.assessmentControllerResult(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AssessmentApi#assessmentControllerResult")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AssessmentApi#assessmentControllerResult")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AssessmentResultDto**](AssessmentResultDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="assessmentControllerSaveAnswers"></a>
# **assessmentControllerSaveAnswers**
> AssessmentSessionDto assessmentControllerSaveAnswers(id)

分屏保存作答（按题序合并；已提交 409）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AssessmentApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AssessmentSessionDto = apiInstance.assessmentControllerSaveAnswers(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AssessmentApi#assessmentControllerSaveAnswers")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AssessmentApi#assessmentControllerSaveAnswers")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AssessmentSessionDto**](AssessmentSessionDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="assessmentControllerSubmit"></a>
# **assessmentControllerSubmit**
> AssessmentResultDto assessmentControllerSubmit(id)

提交并判定（缺项 400；重复提交返回同一结果）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AssessmentApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AssessmentResultDto = apiInstance.assessmentControllerSubmit(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AssessmentApi#assessmentControllerSubmit")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AssessmentApi#assessmentControllerSubmit")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AssessmentResultDto**](AssessmentResultDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

