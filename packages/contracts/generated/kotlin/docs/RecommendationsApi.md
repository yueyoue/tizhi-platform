# RecommendationsApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**recommendControllerGet**](RecommendationsApi.md#recommendControllerGet) | **GET** /v1/recommendations | 推荐位（home/report/content；四模式独立开关可全关） |


<a id="recommendControllerGet"></a>
# **recommendControllerGet**
> RecommendationDto recommendControllerGet(scene, contentId)

推荐位（home/report/content；四模式独立开关可全关）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = RecommendationsApi()
val scene : kotlin.String = scene_example // kotlin.String | 
val contentId : kotlin.String = contentId_example // kotlin.String | 
try {
    val result : RecommendationDto = apiInstance.recommendControllerGet(scene, contentId)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling RecommendationsApi#recommendControllerGet")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling RecommendationsApi#recommendControllerGet")
    e.printStackTrace()
}
```

### Parameters
| **scene** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **contentId** | **kotlin.String**|  | |

### Return type

[**RecommendationDto**](RecommendationDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

