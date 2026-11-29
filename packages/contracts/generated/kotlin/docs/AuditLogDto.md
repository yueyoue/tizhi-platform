
# AuditLogDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | 日志 ID |  |
| **actorId** | **kotlin.String** | 操作人 user_id（系统操作可为 null） |  |
| **actorRole** | **kotlin.String** | 操作人角色（未分配角色为 null） |  |
| **action** | **kotlin.String** | 动作（resource.action 或 admin.access） |  |
| **resource** | **kotlin.String** | 资源域 |  |
| **resourceId** | **kotlin.String** | 资源 ID（如被指派用户 ID） |  |
| **result** | [**inline**](#Result) | 结果 |  |
| **method** | **kotlin.String** | HTTP 方法 |  |
| **path** | **kotlin.String** | 请求路径 |  |
| **ip** | **kotlin.String** | 来源 IP |  |
| **userAgent** | **kotlin.String** | User-Agent |  |
| **before** | [**kotlin.collections.Map&lt;kotlin.String, kotlin.Any&gt;**](kotlin.Any.md) | 变更前值（JSON，可为 null） |  |
| **after** | [**kotlin.collections.Map&lt;kotlin.String, kotlin.Any&gt;**](kotlin.Any.md) | 变更后值（JSON，可为 null） |  |
| **createdAt** | **kotlin.String** | 时间（ISO8601） |  |


<a id="Result"></a>
## Enum: result
| Name | Value |
| ---- | ----- |
| result | success, denied |



