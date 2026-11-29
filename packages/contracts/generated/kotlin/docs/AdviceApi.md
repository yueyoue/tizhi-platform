# AdviceApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**adviceControllerCurrent**](AdviceApi.md#adviceControllerCurrent) | **GET** /v1/advice/current | 当前建议库（四分区固定顺序） |
| [**adviceControllerFoods**](AdviceApi.md#adviceControllerFoods) | **GET** /v1/advice/foods | 食材白名单目录（《既是食品又是中药材的物质目录》） |


<a id="adviceControllerCurrent"></a>
# **adviceControllerCurrent**
> AdviceLibraryDto adviceControllerCurrent(dimension)

当前建议库（四分区固定顺序）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdviceApi()
val dimension : kotlin.String = dimension_example // kotlin.String | optional 体质维度，过滤通用+适配条目
try {
    val result : AdviceLibraryDto = apiInstance.adviceControllerCurrent(dimension)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdviceApi#adviceControllerCurrent")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdviceApi#adviceControllerCurrent")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **dimension** | **kotlin.String**| optional 体质维度，过滤通用+适配条目 | [optional] |

### Return type

[**AdviceLibraryDto**](AdviceLibraryDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adviceControllerFoods"></a>
# **adviceControllerFoods**
> FoodListDto adviceControllerFoods()

食材白名单目录（《既是食品又是中药材的物质目录》）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdviceApi()
try {
    val result : FoodListDto = apiInstance.adviceControllerFoods()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdviceApi#adviceControllerFoods")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdviceApi#adviceControllerFoods")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**FoodListDto**](FoodListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

