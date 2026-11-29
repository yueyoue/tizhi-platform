
# AdminUserDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **userId** | **kotlin.String** | 用户内部 ID |  |
| **phoneMasked** | **kotlin.String** | 脱敏手机号（保留前 3 后 4，服务端脱敏，无 phone 身份为 null） |  |
| **providers** | **kotlin.collections.List&lt;kotlin.String&gt;** | 身份提供方列表 |  |
| **createdAt** | **kotlin.String** | 注册时间（ISO8601） |  |
| **deleted** | **kotlin.Boolean** | 是否已注销 |  |



