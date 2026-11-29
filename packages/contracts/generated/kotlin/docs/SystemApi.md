# SystemApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**healthControllerCheck**](SystemApi.md#healthControllerCheck) | **GET** /v1/health | 健康检查 |


<a id="healthControllerCheck"></a>
# **healthControllerCheck**
> HealthResponseDto healthControllerCheck()

健康检查

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = SystemApi()
try {
    val result : HealthResponseDto = apiInstance.healthControllerCheck()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling SystemApi#healthControllerCheck")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling SystemApi#healthControllerCheck")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**HealthResponseDto**](HealthResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

