
# ReportTemplateDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **version** | **kotlin.String** | 模板版本 |  |
| **status** | [**inline**](#Status) | 状态 |  |
| **layout** | [**kotlin.Any**](.md) | 版式参数 |  |
| **checksum** | **kotlin.String** | 版式指纹（发布时计算） |  |
| **note** | **kotlin.String** | 备注 |  |
| **publishedAt** | **kotlin.String** | 发布时间（ISO8601） |  |
| **createdAt** | **kotlin.String** | 创建时间（ISO8601） |  |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | draft, published |



