
# ConsentStatusItemDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **code** | [**inline**](#Code) | 协议类型 |  |
| **version** | **kotlin.String** | 版本号 |  |
| **title** | **kotlin.String** | 协议标题 |  |
| **requiresSeparateConsent** | **kotlin.Boolean** | 是否必须单独同意（不得与其他协议打包） |  |
| **effectiveAt** | **kotlin.String** | 生效时间（ISO8601） |  |
| **status** | [**inline**](#Status) | 同意状态 |  |
| **consentedVersion** | **kotlin.String** | 当前生效的同意版本（未同意为 null） |  |
| **consentedAt** | **kotlin.String** | 同意时间（ISO8601，未同意为 null） |  |


<a id="Code"></a>
## Enum: code
| Name | Value |
| ---- | ----- |
| code | privacy_policy, user_agreement, health_data |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | granted, outdated, revoked, missing |



