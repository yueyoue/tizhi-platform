
# AdviceEntryDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | 条目内部 ID |  |
| **entryCode** | **kotlin.String** | 可读稳定 code（AI 白名单校验用） |  |
| **partition** | [**inline**](#Partition) | 分区 |  |
| **title** | **kotlin.String** | 短标题 |  |
| **body** | **kotlin.String** | 建议正文（无品牌/链接/剂量） |  |
| **foods** | [**kotlin.collections.List&lt;FoodDto&gt;**](FoodDto.md) |  |  |
| **suitableDimensions** | **kotlin.collections.List&lt;kotlin.String&gt;** | 适用体质（空数组 &#x3D; 通用） |  |
| **sortOrder** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 同分区排序 |  |


<a id="Partition"></a>
## Enum: partition
| Name | Value |
| ---- | ----- |
| partition | diet, routine, exercise, emotion |



