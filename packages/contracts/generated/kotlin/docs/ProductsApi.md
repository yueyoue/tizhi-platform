# ProductsApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**productReviewControllerList**](ProductsApi.md#productReviewControllerList) | **GET** /v1/products/{id}/reviews | 商品评价列表（公开；未隐藏，含商家回复） |


<a id="productReviewControllerList"></a>
# **productReviewControllerList**
> ReviewListDto productReviewControllerList(id, limit, offset)

商品评价列表（公开；未隐藏，含商家回复）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ProductsApi()
val id : kotlin.String = id_example // kotlin.String | 
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
try {
    val result : ReviewListDto = apiInstance.productReviewControllerList(id, limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ProductsApi#productReviewControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ProductsApi#productReviewControllerList")
    e.printStackTrace()
}
```

### Parameters
| **id** | **kotlin.String**|  | |
| **limit** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**|  | |

### Return type

[**ReviewListDto**](ReviewListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

