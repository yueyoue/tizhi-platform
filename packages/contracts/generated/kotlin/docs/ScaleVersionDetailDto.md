
# ScaleVersionDetailDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **code** | **kotlin.String** | 量表标识 |  |
| **version** | **kotlin.String** | 版本号（内容变更必须递增） |  |
| **status** | [**inline**](#Status) | 版本状态 |  |
| **placeholder** | **kotlin.Boolean** | 是否为占位题库（真题到位后置 false） |  |
| **checksum** | **kotlin.String** | 内容指纹（题干/选项/维度/反向/顺序的 sha256） |  |
| **questionCount** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 题目数量 |  |
| **note** | **kotlin.String** | 备注（说明占位/真题状态） |  |
| **publishedAt** | **kotlin.String** | 发布时间（ISO8601，未发布为 null） |  |
| **questions** | [**kotlin.collections.List&lt;ScaleQuestionDto&gt;**](ScaleQuestionDto.md) |  |  |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | draft, published |



