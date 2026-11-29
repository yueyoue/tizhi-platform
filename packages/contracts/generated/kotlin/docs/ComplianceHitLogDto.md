
# ComplianceHitLogDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | 命中记录 ID |  |
| **scene** | [**inline**](#Scene) | 场景 |  |
| **ruleId** | [**inline**](#RuleId) | 规则 ID |  |
| **ruleName** | **kotlin.String** | 规则中文名 |  |
| **severity** | **kotlin.String** | 严重级别 |  |
| **term** | **kotlin.String** | 命中的词 |  |
| **&#x60;field&#x60;** | **kotlin.String** | 来源字段名 |  |
| **textDigest** | **kotlin.String** | 原文指纹（不存原文） |  |
| **textLength** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 原文长度 |  |
| **subjectType** | **kotlin.String** | 业务对象类型 |  |
| **subjectId** | **kotlin.String** | 业务对象 ID |  |
| **actorId** | **kotlin.String** | 操作人 user_id |  |
| **clientType** | **kotlin.String** | 端类型 |  |
| **ruleSetVersion** | **kotlin.String** | 规则集版本 |  |
| **createdAt** | **kotlin.String** | 发生时间（ISO 8601） |  |


<a id="Scene"></a>
## Enum: scene
| Name | Value |
| ---- | ----- |
| scene | product_title, product_selling_point, product_detail, product_tag, review_reply, cs_reply, content, advice, report, ai_output |


<a id="RuleId"></a>
## Enum: ruleId
| Name | Value |
| ---- | ----- |
| ruleId | C1, C2, C3, C4, C5, C6, C7, C8, C9 |



