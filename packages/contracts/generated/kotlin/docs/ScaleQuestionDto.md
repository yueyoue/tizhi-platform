
# ScaleQuestionDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **seq** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 题目顺序（1..N，锁定不可重排） |  |
| **dimension** | [**inline**](#Dimension) | 体质维度 |  |
| **reverse** | **kotlin.Boolean** | 是否反向计分 |  |
| **stem** | **kotlin.String** | 题干 |  |
| **options** | [**kotlin.collections.List&lt;ScaleOptionDto&gt;**](ScaleOptionDto.md) |  |  |


<a id="Dimension"></a>
## Enum: dimension
| Name | Value |
| ---- | ----- |
| dimension | pinghe, qixu, yangxu, yinxu, tanshi, shire, xueyu, qiyu, tebing |



