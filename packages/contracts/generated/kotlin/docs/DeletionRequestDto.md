
# DeletionRequestDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **status** | [**inline**](#Status) | 注销申请状态 |  |
| **reason** | **kotlin.String** | 申请原因（用户填写，可为 null） |  |
| **requestedAt** | **kotlin.String** | 申请时间（ISO8601） |  |
| **coolingOffUntil** | **kotlin.String** | 冷却期截止时间（ISO8601，期内可撤回） |  |
| **cancelledAt** | **kotlin.String** | 撤回时间（ISO8601，未撤回为 null） |  |
| **completedAt** | **kotlin.String** | 清理完成时间（ISO8601，未完成为 null） |  |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | pending, cancelled, completed |



