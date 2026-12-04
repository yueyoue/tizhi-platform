# ContentsApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**contentCategoryControllerList**](ContentsApi.md#contentCategoryControllerList) | **GET** /v1/content-categories | 内容栏目（体质科普/食材百科/四季养生/作息运动） |
| [**contentControllerDetail**](ContentsApi.md#contentControllerDetail) | **GET** /v1/contents/{id} | 内容详情（仅已发布；无商品挂载） |
| [**contentControllerList**](ContentsApi.md#contentControllerList) | **GET** /v1/contents | 内容列表（已发布、分页、栏目筛选） |


<a id="contentCategoryControllerList"></a>
# **contentCategoryControllerList**
> kotlin.collections.List&lt;kotlin.Any&gt; contentCategoryControllerList()

内容栏目（体质科普/食材百科/四季养生/作息运动）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ContentsApi()
try {
    val result : kotlin.collections.List<kotlin.Any> = apiInstance.contentCategoryControllerList()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ContentsApi#contentCategoryControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ContentsApi#contentCategoryControllerList")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;kotlin.Any&gt;**](kotlin.Any.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="contentControllerDetail"></a>
# **contentControllerDetail**
> ContentDto contentControllerDetail(id)

内容详情（仅已发布；无商品挂载）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ContentsApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ContentDto = apiInstance.contentControllerDetail(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ContentsApi#contentControllerDetail")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ContentsApi#contentControllerDetail")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ContentDto**](ContentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="contentControllerList"></a>
# **contentControllerList**
> ContentListDto contentControllerList(category, limit, offset)

内容列表（已发布、分页、栏目筛选）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ContentsApi()
val category : kotlin.String = category_example // kotlin.String | 
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
try {
    val result : ContentListDto = apiInstance.contentControllerList(category, limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ContentsApi#contentControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ContentsApi#contentControllerList")
    e.printStackTrace()
}
```

### Parameters
| **category** | **kotlin.String**|  | |
| **limit** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**|  | |

### Return type

[**ContentListDto**](ContentListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

