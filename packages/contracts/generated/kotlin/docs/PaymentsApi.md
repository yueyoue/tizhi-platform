# PaymentsApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**paymentCallbackControllerMock**](PaymentsApi.md#paymentCallbackControllerMock) | **POST** /v1/payments/callback/mock | Mock 支付回调（仅 mock 通道；复现重复回调/失败路径） |
| [**paymentCallbackControllerWechat**](PaymentsApi.md#paymentCallbackControllerWechat) | **POST** /v1/payments/callback/wechat | 微信支付 V3 回调（验签 + 幂等；重复回调不重复改状态） |
| [**paymentControllerCreate**](PaymentsApi.md#paymentControllerCreate) | **POST** /v1/payments | 发起支付（同一订单 pending 支付单幂等返回；JSAPI 必须带 openId） |
| [**paymentControllerDetail**](PaymentsApi.md#paymentControllerDetail) | **GET** /v1/payments/{id} | 支付单详情（仅本人；他人支付单 403 且写审计） |
| [**paymentControllerMockResult**](PaymentsApi.md#paymentControllerMockResult) | **POST** /v1/payments/{id}/mock-result | Mock 支付结果注入（仅 mock 通道）：success 推进订单已支付，fail 保留待支付 |


<a id="paymentCallbackControllerMock"></a>
# **paymentCallbackControllerMock**
> PaymentCallbackAckDto paymentCallbackControllerMock()

Mock 支付回调（仅 mock 通道；复现重复回调/失败路径）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = PaymentsApi()
try {
    val result : PaymentCallbackAckDto = apiInstance.paymentCallbackControllerMock()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PaymentsApi#paymentCallbackControllerMock")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PaymentsApi#paymentCallbackControllerMock")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**PaymentCallbackAckDto**](PaymentCallbackAckDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="paymentCallbackControllerWechat"></a>
# **paymentCallbackControllerWechat**
> PaymentCallbackAckDto paymentCallbackControllerWechat()

微信支付 V3 回调（验签 + 幂等；重复回调不重复改状态）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = PaymentsApi()
try {
    val result : PaymentCallbackAckDto = apiInstance.paymentCallbackControllerWechat()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PaymentsApi#paymentCallbackControllerWechat")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PaymentsApi#paymentCallbackControllerWechat")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**PaymentCallbackAckDto**](PaymentCallbackAckDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="paymentControllerCreate"></a>
# **paymentControllerCreate**
> PaymentDto paymentControllerCreate()

发起支付（同一订单 pending 支付单幂等返回；JSAPI 必须带 openId）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = PaymentsApi()
try {
    val result : PaymentDto = apiInstance.paymentControllerCreate()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PaymentsApi#paymentControllerCreate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PaymentsApi#paymentControllerCreate")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**PaymentDto**](PaymentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="paymentControllerDetail"></a>
# **paymentControllerDetail**
> PaymentDto paymentControllerDetail(id)

支付单详情（仅本人；他人支付单 403 且写审计）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = PaymentsApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : PaymentDto = apiInstance.paymentControllerDetail(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PaymentsApi#paymentControllerDetail")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PaymentsApi#paymentControllerDetail")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**PaymentDto**](PaymentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="paymentControllerMockResult"></a>
# **paymentControllerMockResult**
> PaymentDto paymentControllerMockResult(id)

Mock 支付结果注入（仅 mock 通道）：success 推进订单已支付，fail 保留待支付

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = PaymentsApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : PaymentDto = apiInstance.paymentControllerMockResult(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling PaymentsApi#paymentControllerMockResult")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling PaymentsApi#paymentControllerMockResult")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**PaymentDto**](PaymentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

