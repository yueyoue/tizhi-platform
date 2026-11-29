
# AssessmentResultDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **sessionId** | **kotlin.String** | 会话 ID |  |
| **status** | [**inline**](#Status) | 会话状态 |  |
| **submittedAt** | **kotlin.String** | 提交时间（ISO8601） |  |
| **result** | [**kotlin.collections.Map&lt;kotlin.String, kotlin.Any&gt;**](kotlin.Any.md) | 结构化判定结果（各维度分、阈值档位、主体质、兼夹；与 T2.2 纯函数输出一致） |  |
| **conclusion** | **kotlin.String** | 结论文案 |  |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | in_progress, submitted |



