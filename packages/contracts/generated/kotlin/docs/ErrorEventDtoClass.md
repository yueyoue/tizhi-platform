
# ErrorEventDtoClass

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | 上报事件 id |  |
| **timestamp** | **kotlin.String** | 事件时间（ISO） |  |
| **method** | **kotlin.String** | HTTP 方法 |  |
| **path** | **kotlin.String** | 请求路径（不含 query） |  |
| **statusCode** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | HTTP 状态码 |  |
| **code** | **kotlin.String** | 统一错误码 |  |
| **errorType** | **kotlin.String** | 异常类型名 |  |
| **message** | **kotlin.String** | 对外安全错误信息（不含内部原文） |  |
| **requestId** | **kotlin.String** | 关联请求 id（响应头 x-request-id） |  [optional] |
| **client** | **kotlin.String** | 请求端类型 |  [optional] |
| **userId** | **kotlin.String** | 登录用户 id（未登录为空） |  [optional] |



