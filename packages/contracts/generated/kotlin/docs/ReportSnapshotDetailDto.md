
# ReportSnapshotDetailDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | 快照 ID |  |
| **assessmentSessionId** | **kotlin.String** | 评测会话 ID |  |
| **scaleVersion** | **kotlin.String** | 量表版本（会话锁定的版本） |  |
| **mappingVersion** | **kotlin.String** | 映射版本（量表版本 + 映射内容指纹） |  |
| **adviceVersion** | **kotlin.String** | 建议库版本 |  |
| **templateVersion** | **kotlin.String** | 模板版本 |  |
| **aiModelVersion** | **kotlin.String** | AI 模型版本（T2.7 接入后填充） |  |
| **promptVersion** | **kotlin.String** | 提示词版本（T2.7 接入后填充） |  |
| **generatedAt** | **kotlin.String** | 生成时间（ISO8601） |  |
| **createdAt** | **kotlin.String** | 落库时间（ISO8601） |  |
| **html** | **kotlin.String** | 渲染后的完整 HTML 快照 |  |
| **conclusion** | [**kotlin.Any**](.md) | 结论副本（判定结果 + 当时命中的建议 entryCode） |  |



