# ClientApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**capabilitiesControllerGet**](ClientApi.md#capabilitiesControllerGet) | **GET** /v1/client/capabilities | 端能力开关（按 x-client 返回） |


<a id="capabilitiesControllerGet"></a>
# **capabilitiesControllerGet**
> CapabilitiesResponseDto capabilitiesControllerGet(xClient)

端能力开关（按 x-client 返回）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = ClientApi()
val xClient : kotlin.String = xClient_example // kotlin.String | 
try {
    val result : CapabilitiesResponseDto = apiInstance.capabilitiesControllerGet(xClient)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling ClientApi#capabilitiesControllerGet")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling ClientApi#capabilitiesControllerGet")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **xClient** | **kotlin.String**|  | [optional] [enum: android, wxmini, web] |

### Return type

[**CapabilitiesResponseDto**](CapabilitiesResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

