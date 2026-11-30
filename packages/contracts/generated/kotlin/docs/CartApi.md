# CartApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**cartControllerAdd**](CartApi.md#cartControllerAdd) | **POST** /v1/cart/items | 加入购物车（同 SKU 合并累加；校验在售/启用/库存） |
| [**cartControllerList**](CartApi.md#cartControllerList) | **GET** /v1/cart | 购物车列表（失效条目实时标记，汇总只计有效项） |
| [**cartControllerRemove**](CartApi.md#cartControllerRemove) | **DELETE** /v1/cart/items/{id} | 删除购物车条目（仅本人条目，他人条目 404） |
| [**cartControllerRemoveInvalid**](CartApi.md#cartControllerRemoveInvalid) | **DELETE** /v1/cart/invalid | 一键清理失效条目（下架/停用/无货/库存不足） |
| [**cartControllerUpdateQuantity**](CartApi.md#cartControllerUpdateQuantity) | **PUT** /v1/cart/items/{id} | 修改数量（1–99，仅本人条目） |


<a id="cartControllerAdd"></a>
# **cartControllerAdd**
> CartDto cartControllerAdd()

加入购物车（同 SKU 合并累加；校验在售/启用/库存）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = CartApi()
try {
    val result : CartDto = apiInstance.cartControllerAdd()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling CartApi#cartControllerAdd")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling CartApi#cartControllerAdd")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**CartDto**](CartDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="cartControllerList"></a>
# **cartControllerList**
> CartDto cartControllerList()

购物车列表（失效条目实时标记，汇总只计有效项）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = CartApi()
try {
    val result : CartDto = apiInstance.cartControllerList()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling CartApi#cartControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling CartApi#cartControllerList")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**CartDto**](CartDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="cartControllerRemove"></a>
# **cartControllerRemove**
> CartDto cartControllerRemove(id)

删除购物车条目（仅本人条目，他人条目 404）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = CartApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : CartDto = apiInstance.cartControllerRemove(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling CartApi#cartControllerRemove")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling CartApi#cartControllerRemove")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**CartDto**](CartDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="cartControllerRemoveInvalid"></a>
# **cartControllerRemoveInvalid**
> CartDto cartControllerRemoveInvalid()

一键清理失效条目（下架/停用/无货/库存不足）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = CartApi()
try {
    val result : CartDto = apiInstance.cartControllerRemoveInvalid()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling CartApi#cartControllerRemoveInvalid")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling CartApi#cartControllerRemoveInvalid")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**CartDto**](CartDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="cartControllerUpdateQuantity"></a>
# **cartControllerUpdateQuantity**
> CartDto cartControllerUpdateQuantity(id)

修改数量（1–99，仅本人条目）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = CartApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : CartDto = apiInstance.cartControllerUpdateQuantity(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling CartApi#cartControllerUpdateQuantity")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling CartApi#cartControllerUpdateQuantity")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**CartDto**](CartDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

