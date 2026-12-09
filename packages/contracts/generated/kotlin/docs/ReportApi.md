# ReportApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**reportControllerCreate**](ReportApi.md#reportControllerCreate) | **POST** /v1/assessments/{id}/report | 渲染并落报告快照（会话须已提交；同模板重复请求幂等） |
| [**reportControllerDetail**](ReportApi.md#reportControllerDetail) | **GET** /v1/reports/{snapshotId} | 单条报告快照（本人；历史快照只读） |
| [**reportControllerLatest**](ReportApi.md#reportControllerLatest) | **GET** /v1/assessments/{id}/report | 会话最新报告（默认 JSON；format&#x3D;html/card 直接给 WebView） |
| [**reportControllerList**](ReportApi.md#reportControllerList) | **GET** /v1/reports | 本人历史报告列表（只返回元信息，不含 HTML） |


<a id="reportControllerCreate"></a>
# **reportControllerCreate**
> ReportSnapshotDetailDto reportControllerCreate(id)

渲染并落报告快照（会话须已提交；同模板重复请求幂等）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ReportApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ReportSnapshotDetailDto = apiInstance.reportControllerCreate(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ReportApi#reportControllerCreate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ReportApi#reportControllerCreate")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ReportSnapshotDetailDto**](ReportSnapshotDetailDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="reportControllerDetail"></a>
# **reportControllerDetail**
> ReportSnapshotDetailDto reportControllerDetail(snapshotId, format)

单条报告快照（本人；历史快照只读）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ReportApi()
val snapshotId : kotlin.String = snapshotId_example // kotlin.String | 
val format : kotlin.Any =  // kotlin.Any | html = 报告页 HTML（导出长图复用同一份）；card = 分享卡 HTML；AI 标识三处恒在
try {
    val result : ReportSnapshotDetailDto = apiInstance.reportControllerDetail(snapshotId, format)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ReportApi#reportControllerDetail")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ReportApi#reportControllerDetail")
    e.printStackTrace()
}
```

### Parameters
| **snapshotId** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **format** | [**kotlin.Any**](.md)| html &#x3D; 报告页 HTML（导出长图复用同一份）；card &#x3D; 分享卡 HTML；AI 标识三处恒在 | [optional] |

### Return type

[**ReportSnapshotDetailDto**](ReportSnapshotDetailDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="reportControllerLatest"></a>
# **reportControllerLatest**
> ReportSnapshotDetailDto reportControllerLatest(id, format)

会话最新报告（默认 JSON；format&#x3D;html/card 直接给 WebView）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ReportApi()
val id : kotlin.String = id_example // kotlin.String | 
val format : kotlin.Any =  // kotlin.Any | html = 报告页 HTML（导出长图复用同一份）；card = 分享卡 HTML；AI 标识三处恒在
try {
    val result : ReportSnapshotDetailDto = apiInstance.reportControllerLatest(id, format)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ReportApi#reportControllerLatest")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ReportApi#reportControllerLatest")
    e.printStackTrace()
}
```

### Parameters
| **id** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **format** | [**kotlin.Any**](.md)| html &#x3D; 报告页 HTML（导出长图复用同一份）；card &#x3D; 分享卡 HTML；AI 标识三处恒在 | [optional] |

### Return type

[**ReportSnapshotDetailDto**](ReportSnapshotDetailDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="reportControllerList"></a>
# **reportControllerList**
> ReportListDto reportControllerList(limit, offset)

本人历史报告列表（只返回元信息，不含 HTML）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ReportApi()
val limit : kotlin.String = limit_example // kotlin.String | 默认 20，最大 100
val offset : kotlin.String = offset_example // kotlin.String | 默认 0
try {
    val result : ReportListDto = apiInstance.reportControllerList(limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ReportApi#reportControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ReportApi#reportControllerList")
    e.printStackTrace()
}
```

### Parameters
| **limit** | **kotlin.String**| 默认 20，最大 100 | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**| 默认 0 | [optional] |

### Return type

[**ReportListDto**](ReportListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

