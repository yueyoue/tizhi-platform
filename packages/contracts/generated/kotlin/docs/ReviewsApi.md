# ReviewsApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**reviewControllerCreate**](ReviewsApi.md#reviewControllerCreate) | **POST** /v1/reviews | 提交商品评价（购买校验 + 合规词库校验；一单一商品一评） |


<a id="reviewControllerCreate"></a>
# **reviewControllerCreate**
> ReviewDto reviewControllerCreate()

提交商品评价（购买校验 + 合规词库校验；一单一商品一评）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ReviewsApi()
try {
    val result : ReviewDto = apiInstance.reviewControllerCreate()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ReviewsApi#reviewControllerCreate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ReviewsApi#reviewControllerCreate")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ReviewDto**](ReviewDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

