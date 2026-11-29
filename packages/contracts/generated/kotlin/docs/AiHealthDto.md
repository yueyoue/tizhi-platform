
# AiHealthDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **provider** | **kotlin.String** | 模型提供方 |  |
| **model** | **kotlin.String** | 模型名 |  |
| **modelVersion** | **kotlin.String** | 模型版本 |  |
| **promptVersion** | **kotlin.String** | 当前已发布提示词版本 |  |
| **windowDays** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 统计窗口（天） |  |
| **invocations** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 窗口内调用数 |  |
| **successRate** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 通过校验率（含缓存命中） |  |
| **cacheHitRate** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 缓存命中率 |  |
| **fallbackRate** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 降级率（rejected + timeout + error） |  |



