
# ComplianceHitDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **ruleId** | [**inline**](#RuleId) | 规则 ID |  |
| **ruleName** | **kotlin.String** | 规则中文名 |  |
| **severity** | **kotlin.String** | 严重级别：block 命中即拦截 |  |
| **term** | **kotlin.String** | 命中的词或正则片段 |  |
| **index** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 在原文中的起始位置 |  |
| **message** | **kotlin.String** | 命中说明（规则 ID + 规则名 + 命中词） |  |


<a id="RuleId"></a>
## Enum: ruleId
| Name | Value |
| ---- | ----- |
| ruleId | C1, C2, C3, C4, C5, C6, C7, C8, C9 |



