# ScaleApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**scaleControllerCurrent**](ScaleApi.md#scaleControllerCurrent) | **GET** /v1/scale/current | 当前生效量表（27 题结构 + 5 级选项） |
| [**scaleControllerLabelGroups**](ScaleApi.md#scaleControllerLabelGroups) | **GET** /v1/scale/labels | 标签映射（按部位分组，每部位最多 3 个，超出折叠） |
| [**scaleControllerVersion**](ScaleApi.md#scaleControllerVersion) | **GET** /v1/scale/versions/{version} | 指定版本量表详情（题目按 seq 升序） |
| [**scaleControllerVersions**](ScaleApi.md#scaleControllerVersions) | **GET** /v1/scale/versions | 量表版本列表 |


<a id="scaleControllerCurrent"></a>
# **scaleControllerCurrent**
> ScaleVersionDetailDto scaleControllerCurrent()

当前生效量表（27 题结构 + 5 级选项）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ScaleApi()
try {
    val result : ScaleVersionDetailDto = apiInstance.scaleControllerCurrent()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ScaleApi#scaleControllerCurrent")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ScaleApi#scaleControllerCurrent")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ScaleVersionDetailDto**](ScaleVersionDetailDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="scaleControllerLabelGroups"></a>
# **scaleControllerLabelGroups**
> LabelGroupsDto scaleControllerLabelGroups()

标签映射（按部位分组，每部位最多 3 个，超出折叠）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ScaleApi()
try {
    val result : LabelGroupsDto = apiInstance.scaleControllerLabelGroups()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ScaleApi#scaleControllerLabelGroups")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ScaleApi#scaleControllerLabelGroups")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**LabelGroupsDto**](LabelGroupsDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="scaleControllerVersion"></a>
# **scaleControllerVersion**
> ScaleVersionDetailDto scaleControllerVersion(version)

指定版本量表详情（题目按 seq 升序）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ScaleApi()
val version : kotlin.String = version_example // kotlin.String | 
try {
    val result : ScaleVersionDetailDto = apiInstance.scaleControllerVersion(version)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ScaleApi#scaleControllerVersion")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ScaleApi#scaleControllerVersion")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **version** | **kotlin.String**|  | |

### Return type

[**ScaleVersionDetailDto**](ScaleVersionDetailDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="scaleControllerVersions"></a>
# **scaleControllerVersions**
> ScaleVersionListDto scaleControllerVersions()

量表版本列表

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ScaleApi()
try {
    val result : ScaleVersionListDto = apiInstance.scaleControllerVersions()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ScaleApi#scaleControllerVersions")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ScaleApi#scaleControllerVersions")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ScaleVersionListDto**](ScaleVersionListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

