
# MetricsSnapshotDtoClass

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **generatedAt** | **kotlin.String** | 快照生成时间（ISO） |  |
| **total** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 窗口内请求总数 |  |
| **statusClasses** | [**StatusClassesDtoClass**](StatusClassesDtoClass.md) | 按状态档位分布 |  |
| **errorRate** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 5xx 占比（0–1） |  |
| **avgLatencyMs** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 平均耗时（毫秒） |  |
| **p95LatencyMs** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | P95 耗时（毫秒） |  |
| **topPaths** | [**kotlin.collections.List&lt;TopPathDtoClass&gt;**](TopPathDtoClass.md) | 请求量前 5 的路径 |  |



