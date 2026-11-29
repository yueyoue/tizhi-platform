# AccountApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**accountControllerCancelDeletion**](AccountApi.md#accountControllerCancelDeletion) | **POST** /v1/account/deletion/cancel | 撤回注销（手机号 + 验证码；注销后无法登录，故不要求会话） |
| [**accountControllerDeletionStatus**](AccountApi.md#accountControllerDeletionStatus) | **GET** /v1/account/deletion | 查询注销申请状态 |
| [**accountControllerExport**](AccountApi.md#accountControllerExport) | **GET** /v1/account/export | 导出本人全量数据（查阅/复制权） |
| [**accountControllerRequestDeletion**](AccountApi.md#accountControllerRequestDeletion) | **POST** /v1/account/deletion | 申请注销（立即冻结登录，冷却期内可验证码撤回） |


<a id="accountControllerCancelDeletion"></a>
# **accountControllerCancelDeletion**
> CancelDeletionResponseDto accountControllerCancelDeletion()

撤回注销（手机号 + 验证码；注销后无法登录，故不要求会话）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AccountApi()
try {
    val result : CancelDeletionResponseDto = apiInstance.accountControllerCancelDeletion()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AccountApi#accountControllerCancelDeletion")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AccountApi#accountControllerCancelDeletion")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**CancelDeletionResponseDto**](CancelDeletionResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="accountControllerDeletionStatus"></a>
# **accountControllerDeletionStatus**
> DeletionStatusResponseDto accountControllerDeletionStatus()

查询注销申请状态

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AccountApi()
try {
    val result : DeletionStatusResponseDto = apiInstance.accountControllerDeletionStatus()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AccountApi#accountControllerDeletionStatus")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AccountApi#accountControllerDeletionStatus")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**DeletionStatusResponseDto**](DeletionStatusResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="accountControllerExport"></a>
# **accountControllerExport**
> AccountExportDto accountControllerExport()

导出本人全量数据（查阅/复制权）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AccountApi()
try {
    val result : AccountExportDto = apiInstance.accountControllerExport()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AccountApi#accountControllerExport")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AccountApi#accountControllerExport")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AccountExportDto**](AccountExportDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="accountControllerRequestDeletion"></a>
# **accountControllerRequestDeletion**
> DeletionRequestDto accountControllerRequestDeletion()

申请注销（立即冻结登录，冷却期内可验证码撤回）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AccountApi()
try {
    val result : DeletionRequestDto = apiInstance.accountControllerRequestDeletion()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AccountApi#accountControllerRequestDeletion")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AccountApi#accountControllerRequestDeletion")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**DeletionRequestDto**](DeletionRequestDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

