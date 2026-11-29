
# LabelGroupDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **bodyPart** | [**inline**](#BodyPart) | 3D 标注部位 |  |
| **bodyPartLabel** | **kotlin.String** | 部位中文名 |  |
| **total** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 该部位标签总数（分页前） |  |
| **truncated** | **kotlin.Boolean** | 是否因每部位上限（3）被折叠 |  |
| **items** | [**kotlin.collections.List&lt;LabelItemDto&gt;**](LabelItemDto.md) |  |  |


<a id="BodyPart"></a>
## Enum: bodyPart
| Name | Value |
| ---- | ----- |
| bodyPart | full_body, limbs, abdomen, hands_feet, mouth, chest, face, skin, lower_abdomen, nose, emotion |



