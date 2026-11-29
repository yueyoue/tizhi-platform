
# AssessmentSessionDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | 会话 ID |  |
| **status** | [**inline**](#Status) | 会话状态 |  |
| **version** | **kotlin.String** | 锁定的量表版本 |  |
| **questionCount** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 题目总数 |  |
| **answeredCount** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 已答题数 |  |
| **answeredSeqs** | [**kotlin.collections.List&lt;java.math.BigDecimal&gt;**](java.math.BigDecimal.md) | 已答题序（升序） |  |
| **answers** | [**kotlin.collections.Map&lt;kotlin.String, java.math.BigDecimal&gt;**](java.math.BigDecimal.md) | 作答快照：题序 → 分值（1-5） |  |
| **createdAt** | **kotlin.String** | 创建时间（ISO8601） |  |
| **updatedAt** | **kotlin.String** | 最后更新时间（ISO8601） |  |
| **submittedAt** | **kotlin.String** | 提交时间（ISO8601，未提交为 null） |  |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | in_progress, submitted |



