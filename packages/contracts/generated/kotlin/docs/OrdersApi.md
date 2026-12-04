# OrdersApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**afterSaleControllerApply**](OrdersApi.md#afterSaleControllerApply) | **POST** /v1/orders/{id}/after-sales | 申请售后（按订单项数量；completed 需在 7 天内；金额服务端计算） |
| [**afterSaleControllerList**](OrdersApi.md#afterSaleControllerList) | **GET** /v1/orders/{id}/after-sales | 本人订单的售后记录（他人订单 403 + denied 审计） |
| [**invoiceControllerApply**](OrdersApi.md#invoiceControllerApply) | **POST** /v1/orders/{id}/invoice | 申请电子发票（一单一票；同参数重复申请幂等） |
| [**invoiceControllerGet**](OrdersApi.md#invoiceControllerGet) | **GET** /v1/orders/{id}/invoice | 查询发票申请状态（仅本人订单） |
| [**orderControllerCancel**](OrdersApi.md#orderControllerCancel) | **POST** /v1/orders/{id}/cancel | 取消订单（仅待支付；取消回补库存） |
| [**orderControllerConfirm**](OrdersApi.md#orderControllerConfirm) | **POST** /v1/orders/{id}/confirm | 确认收货（仅已发货 → 已完成） |
| [**orderControllerCreate**](OrdersApi.md#orderControllerCreate) | **POST** /v1/orders | 下单（服务端重算金额、事务扣库存、幂等键防重复下单） |
| [**orderControllerDetail**](OrdersApi.md#orderControllerDetail) | **GET** /v1/orders/{id} | 订单详情（仅本人；他人订单 403 且写审计） |
| [**orderControllerList**](OrdersApi.md#orderControllerList) | **GET** /v1/orders | 本人订单列表（按状态过滤、分页） |
| [**orderControllerPreview**](OrdersApi.md#orderControllerPreview) | **POST** /v1/orders/preview | 结算预览（items 省略则取购物车；金额服务端计算，S1） |
| [**shipmentControllerLogistics**](OrdersApi.md#shipmentControllerLogistics) | **GET** /v1/orders/{id}/logistics | 查物流（本人订单；未发货 404；物流状态与事件来自 LogisticsProvider） |


<a id="afterSaleControllerApply"></a>
# **afterSaleControllerApply**
> AfterSaleDto afterSaleControllerApply(id)

申请售后（按订单项数量；completed 需在 7 天内；金额服务端计算）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AfterSaleDto = apiInstance.afterSaleControllerApply(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#afterSaleControllerApply")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#afterSaleControllerApply")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AfterSaleDto**](AfterSaleDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="afterSaleControllerList"></a>
# **afterSaleControllerList**
> AfterSaleListDto afterSaleControllerList(id)

本人订单的售后记录（他人订单 403 + denied 审计）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AfterSaleListDto = apiInstance.afterSaleControllerList(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#afterSaleControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#afterSaleControllerList")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AfterSaleListDto**](AfterSaleListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="invoiceControllerApply"></a>
# **invoiceControllerApply**
> InvoiceDto invoiceControllerApply(id)

申请电子发票（一单一票；同参数重复申请幂等）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : InvoiceDto = apiInstance.invoiceControllerApply(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#invoiceControllerApply")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#invoiceControllerApply")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**InvoiceDto**](InvoiceDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="invoiceControllerGet"></a>
# **invoiceControllerGet**
> InvoiceDto invoiceControllerGet(id)

查询发票申请状态（仅本人订单）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : InvoiceDto = apiInstance.invoiceControllerGet(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#invoiceControllerGet")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#invoiceControllerGet")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**InvoiceDto**](InvoiceDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="orderControllerCancel"></a>
# **orderControllerCancel**
> OrderDto orderControllerCancel(id)

取消订单（仅待支付；取消回补库存）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : OrderDto = apiInstance.orderControllerCancel(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#orderControllerCancel")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#orderControllerCancel")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**OrderDto**](OrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="orderControllerConfirm"></a>
# **orderControllerConfirm**
> OrderDto orderControllerConfirm(id)

确认收货（仅已发货 → 已完成）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : OrderDto = apiInstance.orderControllerConfirm(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#orderControllerConfirm")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#orderControllerConfirm")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**OrderDto**](OrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="orderControllerCreate"></a>
# **orderControllerCreate**
> OrderDto orderControllerCreate()

下单（服务端重算金额、事务扣库存、幂等键防重复下单）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
try {
    val result : OrderDto = apiInstance.orderControllerCreate()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#orderControllerCreate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#orderControllerCreate")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**OrderDto**](OrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="orderControllerDetail"></a>
# **orderControllerDetail**
> OrderDto orderControllerDetail(id)

订单详情（仅本人；他人订单 403 且写审计）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : OrderDto = apiInstance.orderControllerDetail(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#orderControllerDetail")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#orderControllerDetail")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**OrderDto**](OrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="orderControllerList"></a>
# **orderControllerList**
> OrderListDto orderControllerList()

本人订单列表（按状态过滤、分页）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
try {
    val result : OrderListDto = apiInstance.orderControllerList()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#orderControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#orderControllerList")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**OrderListDto**](OrderListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="orderControllerPreview"></a>
# **orderControllerPreview**
> OrderPreviewDto orderControllerPreview()

结算预览（items 省略则取购物车；金额服务端计算，S1）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
try {
    val result : OrderPreviewDto = apiInstance.orderControllerPreview()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#orderControllerPreview")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#orderControllerPreview")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**OrderPreviewDto**](OrderPreviewDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="shipmentControllerLogistics"></a>
# **shipmentControllerLogistics**
> LogisticsDto shipmentControllerLogistics(id)

查物流（本人订单；未发货 404；物流状态与事件来自 LogisticsProvider）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = OrdersApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : LogisticsDto = apiInstance.shipmentControllerLogistics(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling OrdersApi#shipmentControllerLogistics")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling OrdersApi#shipmentControllerLogistics")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**LogisticsDto**](LogisticsDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

