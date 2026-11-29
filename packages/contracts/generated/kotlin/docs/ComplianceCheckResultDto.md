
# ComplianceCheckResultDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **verdict** | [**inline**](#Verdict) | 放行或拦截 |  |
| **scene** | [**inline**](#Scene) | 场景 |  |
| **&#x60;field&#x60;** | **kotlin.String** | 来源字段名 |  |
| **ruleSetVersion** | **kotlin.String** | 规则集版本（词库变更必须递增） |  |
| **ruleSetFingerprint** | **kotlin.String** | 规则集指纹（规则目录 + 全部词表） |  |
| **textDigest** | **kotlin.String** | 原文 sha256 前 32 hex（不存原文） |  |
| **textLength** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 原文长度（字符数） |  |
| **hits** | [**kotlin.collections.List&lt;ComplianceHitDto&gt;**](ComplianceHitDto.md) |  |  |


<a id="Verdict"></a>
## Enum: verdict
| Name | Value |
| ---- | ----- |
| verdict | pass, block |


<a id="Scene"></a>
## Enum: scene
| Name | Value |
| ---- | ----- |
| scene | product_title, product_selling_point, product_detail, product_tag, review_reply, cs_reply, content, advice, report, ai_output |



