
# ComplianceRuleDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | [**inline**](#Id) | 规则 ID |  |
| **name** | **kotlin.String** | 规则中文名 |  |
| **description** | **kotlin.String** | 规则说明（含需求依据） |  |
| **severity** | **kotlin.String** | 严重级别 |  |
| **scenes** | [**inline**](#kotlin.collections.List&lt;Scenes&gt;) | 适用场景 |  |


<a id="Id"></a>
## Enum: id
| Name | Value |
| ---- | ----- |
| id | C1, C2, C3, C4, C5, C6, C7, C8, C9 |


<a id="kotlin.collections.List<Scenes>"></a>
## Enum: scenes
| Name | Value |
| ---- | ----- |
| scenes | product_title, product_selling_point, product_detail, product_tag, review_reply, cs_reply, content, advice, report, ai_output |



