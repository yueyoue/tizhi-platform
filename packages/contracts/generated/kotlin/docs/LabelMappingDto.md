
# LabelMappingDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **seq** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 题序 |  |
| **dimension** | **kotlin.String** | 体质维度 |  |
| **phraseCode** | **kotlin.String** | 标签短语 code（库内值） |  |
| **labelText** | **kotlin.String** | 标签文字（表现描述，禁证候名） |  |
| **bodyPart** | [**inline**](#BodyPart) | 3D 标注部位 |  |
| **bodyPartLabel** | **kotlin.String** | 部位中文名 |  |


<a id="BodyPart"></a>
## Enum: bodyPart
| Name | Value |
| ---- | ----- |
| bodyPart | full_body, limbs, abdomen, hands_feet, mouth, chest, face, skin, lower_abdomen, nose, emotion |



