
# AiPromptDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **version** | **kotlin.String** | 提示词版本 |  |
| **status** | [**inline**](#Status) | 状态 |  |
| **systemPrompt** | **kotlin.String** | 系统约束（角色 + 禁止事项） |  |
| **userTemplate** | **kotlin.String** | 用户消息模板（占位符 {{conclusion}}/{{advice}}/{{ageBand}}） |  |
| **outputSchema** | **kotlin.String** | 输出契约版本 |  |
| **checksum** | **kotlin.String** | 提示词指纹（发布时计算） |  |
| **note** | **kotlin.String** | 备注 |  |
| **publishedAt** | **kotlin.String** | 发布时间（ISO8601） |  |
| **createdAt** | **kotlin.String** | 创建时间（ISO8601） |  |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | draft, published |



