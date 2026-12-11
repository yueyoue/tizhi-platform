
# PrivacyPolicyResponseDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **version** | **kotlin.String** | 隐私政策版本（与 agreement_version 中 privacy_policy 版本一致） |  |
| **effectiveAt** | **kotlin.String** | 生效时间（ISO 8601） |  |
| **title** | **kotlin.String** | 标题 |  |
| **intro** | **kotlin.String** | 引言 |  |
| **sections** | [**kotlin.collections.List&lt;PrivacySectionDto&gt;**](PrivacySectionDto.md) | 正文小节 |  |
| **collectedItems** | [**kotlin.collections.List&lt;PrivacyCollectedItemDto&gt;**](PrivacyCollectedItemDto.md) | 按类别列明的收集项 |  |
| **sdkStatement** | **kotlin.String** | SDK 总体声明 |  |
| **sdks** | [**kotlin.collections.List&lt;PrivacySdkDto&gt;**](PrivacySdkDto.md) | 随包 SDK / 运行库清单 |  |
| **rights** | [**kotlin.collections.List&lt;PrivacyRightDto&gt;**](PrivacyRightDto.md) | 用户权利与行使路径 |  |
| **contact** | **kotlin.String** | 联系方式 |  |
| **disclaimer** | **kotlin.String** | 演示声明 |  |



