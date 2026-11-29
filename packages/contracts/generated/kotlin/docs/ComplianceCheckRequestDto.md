
# ComplianceCheckRequestDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **scene** | [**inline**](#Scene) | 合规场景 |  |
| **text** | **kotlin.String** | 待校验文案（1–20000 字，原文不落库） |  |
| **&#x60;field&#x60;** | **kotlin.String** | 来源字段名，如 title / detail / reply |  [optional] |
| **subjectType** | **kotlin.String** | 业务对象类型，如 product / review / content |  [optional] |
| **subjectId** | **kotlin.String** | 业务对象 ID（复核时按它回业务表取原文） |  [optional] |


<a id="Scene"></a>
## Enum: scene
| Name | Value |
| ---- | ----- |
| scene | product_title, product_selling_point, product_detail, product_tag, review_reply, cs_reply, content, advice, report, ai_output |



