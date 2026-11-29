
# AdminReportDetailDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** | 快照 ID |  |
| **assessmentSessionId** | **kotlin.String** | 评测会话 ID |  |
| **userId** | **kotlin.String** | 用户 ID（内部标识） |  |
| **userPhoneMasked** | **kotlin.String** | 用户手机号（服务端脱敏；无手机号身份为 null） |  |
| **scaleVersion** | **kotlin.String** | 量表版本 |  |
| **mappingVersion** | **kotlin.String** | 映射版本（量表版本 + 映射指纹） |  |
| **adviceVersion** | **kotlin.String** | 建议库版本 |  |
| **templateVersion** | **kotlin.String** | 模板版本 |  |
| **aiModelVersion** | **kotlin.String** | AI 模型版本 |  |
| **promptVersion** | **kotlin.String** | 提示词版本 |  |
| **generatedAt** | **kotlin.String** | 生成时间（ISO8601） |  |
| **createdAt** | **kotlin.String** | 落库时间（ISO8601） |  |
| **html** | **kotlin.String** | 渲染后的完整 HTML 快照（含「我的作答」，即作答明细） |  |
| **conclusion** | [**kotlin.Any**](.md) | 结论副本（判定结果 + 当时命中的建议 entryCode） |  |



