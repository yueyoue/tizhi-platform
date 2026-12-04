# SupplierApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**supplierControllerCreateProduct**](SupplierApi.md#supplierControllerCreateProduct) | **POST** /v1/supplier/products | 提交供货商品（供货价/可供库存/资质） |
| [**supplierControllerOrder**](SupplierApi.md#supplierControllerOrder) | **GET** /v1/supplier/orders/{id} | 供货单详情（仅自己的） |
| [**supplierControllerOrders**](SupplierApi.md#supplierControllerOrders) | **GET** /v1/supplier/orders | 我的供货单（不含消费者信息） |
| [**supplierControllerProduct**](SupplierApi.md#supplierControllerProduct) | **GET** /v1/supplier/products/{id} | 供货商品详情（仅自己的） |
| [**supplierControllerProducts**](SupplierApi.md#supplierControllerProducts) | **GET** /v1/supplier/products | 我的供货商品 |
| [**supplierControllerProfile**](SupplierApi.md#supplierControllerProfile) | **GET** /v1/supplier/profile | 我的供货商档案 |
| [**supplierControllerSettlements**](SupplierApi.md#supplierControllerSettlements) | **GET** /v1/supplier/settlements | 我的结算单（金额服务端汇总） |
| [**supplierControllerShip**](SupplierApi.md#supplierControllerShip) | **POST** /v1/supplier/orders/{id}/ship | 供货单发货（填承运商与物流单号） |


<a id="supplierControllerCreateProduct"></a>
# **supplierControllerCreateProduct**
> SupplyProductDto supplierControllerCreateProduct()

提交供货商品（供货价/可供库存/资质）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SupplierApi()
try {
    val result : SupplyProductDto = apiInstance.supplierControllerCreateProduct()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SupplierApi#supplierControllerCreateProduct")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SupplierApi#supplierControllerCreateProduct")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**SupplyProductDto**](SupplyProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="supplierControllerOrder"></a>
# **supplierControllerOrder**
> SupplyOrderDto supplierControllerOrder(id)

供货单详情（仅自己的）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SupplierApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : SupplyOrderDto = apiInstance.supplierControllerOrder(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SupplierApi#supplierControllerOrder")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SupplierApi#supplierControllerOrder")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**SupplyOrderDto**](SupplyOrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="supplierControllerOrders"></a>
# **supplierControllerOrders**
> SupplyOrderListDto supplierControllerOrders(limit, offset)

我的供货单（不含消费者信息）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SupplierApi()
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
try {
    val result : SupplyOrderListDto = apiInstance.supplierControllerOrders(limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SupplierApi#supplierControllerOrders")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SupplierApi#supplierControllerOrders")
    e.printStackTrace()
}
```

### Parameters
| **limit** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**|  | |

### Return type

[**SupplyOrderListDto**](SupplyOrderListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="supplierControllerProduct"></a>
# **supplierControllerProduct**
> SupplyProductDto supplierControllerProduct(id)

供货商品详情（仅自己的）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SupplierApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : SupplyProductDto = apiInstance.supplierControllerProduct(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SupplierApi#supplierControllerProduct")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SupplierApi#supplierControllerProduct")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**SupplyProductDto**](SupplyProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="supplierControllerProducts"></a>
# **supplierControllerProducts**
> SupplyProductListDto supplierControllerProducts(limit, offset)

我的供货商品

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SupplierApi()
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
try {
    val result : SupplyProductListDto = apiInstance.supplierControllerProducts(limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SupplierApi#supplierControllerProducts")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SupplierApi#supplierControllerProducts")
    e.printStackTrace()
}
```

### Parameters
| **limit** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**|  | |

### Return type

[**SupplyProductListDto**](SupplyProductListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="supplierControllerProfile"></a>
# **supplierControllerProfile**
> SupplierDto supplierControllerProfile()

我的供货商档案

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SupplierApi()
try {
    val result : SupplierDto = apiInstance.supplierControllerProfile()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SupplierApi#supplierControllerProfile")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SupplierApi#supplierControllerProfile")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**SupplierDto**](SupplierDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="supplierControllerSettlements"></a>
# **supplierControllerSettlements**
> SettlementListDto supplierControllerSettlements()

我的结算单（金额服务端汇总）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SupplierApi()
try {
    val result : SettlementListDto = apiInstance.supplierControllerSettlements()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SupplierApi#supplierControllerSettlements")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SupplierApi#supplierControllerSettlements")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**SettlementListDto**](SettlementListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="supplierControllerShip"></a>
# **supplierControllerShip**
> SupplyOrderDto supplierControllerShip(id)

供货单发货（填承运商与物流单号）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SupplierApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : SupplyOrderDto = apiInstance.supplierControllerShip(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SupplierApi#supplierControllerShip")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SupplierApi#supplierControllerShip")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**SupplyOrderDto**](SupplyOrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

