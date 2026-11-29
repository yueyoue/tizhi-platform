
# AiInvocationDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) | 调用结果 |  |
| **provider** | **kotlin.String** | 模型提供方 |  |
| **model** | **kotlin.String** | 模型名 |  |
| **modelVersion** | **kotlin.String** | 模型版本（落快照 aiModelVersion） |  |
| **promptVersion** | **kotlin.String** | 提示词版本（落快照 promptVersion） |  |
| **cacheHit** | **kotlin.Boolean** | 是否缓存命中 |  |
| **reasonCode** | **kotlin.String** | 拒绝/失败原因码 |  |
| **latencyMs** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 耗时（毫秒） |  |
| **requestSummary** | [**kotlin.Any**](.md) | 请求摘要（维度码/年龄段/entryCode，不含作答明细） |  |
| **responseRaw** | **kotlin.String** | 响应原文（截断 16KB） |  |
| **validationErrors** | [**kotlin.Any**](.md) | 校验错误明细 |  |
| **createdAt** | **kotlin.String** | 调用时间（ISO8601） |  |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | success, rejected, timeout, error |



