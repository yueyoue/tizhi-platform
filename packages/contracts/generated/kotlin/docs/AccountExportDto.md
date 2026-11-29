
# AccountExportDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **exportedAt** | **kotlin.String** | 导出时间（ISO8601） |  |
| **sections** | [**kotlin.collections.Map&lt;kotlin.String, kotlin.Any&gt;**](kotlin.Any.md) | 按数据域组织的全量数据：profile / identities / sessions / consents / deletionRequests；健康与评测数据域（T2.4 建表后）并入同一 sections，不另开接口。会话域不含 refresh 令牌哈希。 |  |



