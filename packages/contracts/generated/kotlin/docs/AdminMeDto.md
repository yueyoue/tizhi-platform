
# AdminMeDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **userId** | **kotlin.String** | 当前登录用户 ID |  |
| **role** | [**inline**](#Role) | 后台角色 |  |
| **permissions** | **kotlin.collections.List&lt;kotlin.String&gt;** | 该角色的权限位（resource:action） |  |


<a id="Role"></a>
## Enum: role
| Name | Value |
| ---- | ----- |
| role | platform_ops, platform_cs, platform_finance, content_editor, compliance_reviewer, supplier, system_admin |



