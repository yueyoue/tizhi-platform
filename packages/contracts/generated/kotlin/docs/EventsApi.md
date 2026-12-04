# EventsApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**eventsControllerTrack**](EventsApi.md#eventsControllerTrack) | **POST** /v1/events | 记录浏览/点击/下单埋点（不含健康数据） |


<a id="eventsControllerTrack"></a>
# **eventsControllerTrack**
> eventsControllerTrack()

记录浏览/点击/下单埋点（不含健康数据）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = EventsApi()
try {
    apiInstance.eventsControllerTrack()
} catch (e: ClientException) {
    println("4xx response calling EventsApi#eventsControllerTrack")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling EventsApi#eventsControllerTrack")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

null (empty response body)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: Not defined

