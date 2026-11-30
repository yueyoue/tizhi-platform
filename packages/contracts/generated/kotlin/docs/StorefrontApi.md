# StorefrontApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**storefrontControllerCategories**](StorefrontApi.md#storefrontControllerCategories) | **GET** /v1/categories | 启用中的商品分类（扁平，含 parentId） |
| [**storefrontControllerDetail**](StorefrontApi.md#storefrontControllerDetail) | **GET** /v1/products/{id} | 商品详情（仅在售；草稿/下架/无可售 SKU 一律 404） |
| [**storefrontControllerListProducts**](StorefrontApi.md#storefrontControllerListProducts) | **GET** /v1/products | 商品列表（仅在售；可按分类/标签/关键字筛选，分页） |
| [**storefrontControllerTags**](StorefrontApi.md#storefrontControllerTags) | **GET** /v1/tags | 启用中的客观属性标签（可按 type 过滤） |


<a id="storefrontControllerCategories"></a>
# **storefrontControllerCategories**
> StorefrontCategoryListDto storefrontControllerCategories()

启用中的商品分类（扁平，含 parentId）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = StorefrontApi()
try {
    val result : StorefrontCategoryListDto = apiInstance.storefrontControllerCategories()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling StorefrontApi#storefrontControllerCategories")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling StorefrontApi#storefrontControllerCategories")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**StorefrontCategoryListDto**](StorefrontCategoryListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="storefrontControllerDetail"></a>
# **storefrontControllerDetail**
> StorefrontProductDto storefrontControllerDetail(id)

商品详情（仅在售；草稿/下架/无可售 SKU 一律 404）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = StorefrontApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : StorefrontProductDto = apiInstance.storefrontControllerDetail(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling StorefrontApi#storefrontControllerDetail")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling StorefrontApi#storefrontControllerDetail")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**StorefrontProductDto**](StorefrontProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="storefrontControllerListProducts"></a>
# **storefrontControllerListProducts**
> StorefrontProductListDto storefrontControllerListProducts()

商品列表（仅在售；可按分类/标签/关键字筛选，分页）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = StorefrontApi()
try {
    val result : StorefrontProductListDto = apiInstance.storefrontControllerListProducts()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling StorefrontApi#storefrontControllerListProducts")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling StorefrontApi#storefrontControllerListProducts")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**StorefrontProductListDto**](StorefrontProductListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="storefrontControllerTags"></a>
# **storefrontControllerTags**
> StorefrontTagListDto storefrontControllerTags()

启用中的客观属性标签（可按 type 过滤）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = StorefrontApi()
try {
    val result : StorefrontTagListDto = apiInstance.storefrontControllerTags()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling StorefrontApi#storefrontControllerTags")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling StorefrontApi#storefrontControllerTags")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**StorefrontTagListDto**](StorefrontTagListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

