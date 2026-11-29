# AdminApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**adminControllerAuditLogs**](AdminApi.md#adminControllerAuditLogs) | **GET** /v1/admin/audit-logs | 审计日志查询/导出（按时间倒序，只读） |
| [**adminControllerMe**](AdminApi.md#adminControllerMe) | **GET** /v1/admin/me | 当前后台账号的角色与权限位（未分配角色 403） |
| [**adminControllerRoles**](AdminApi.md#adminControllerRoles) | **GET** /v1/admin/roles | 角色权限矩阵（后台菜单与权限页复用同一份） |
| [**adminControllerScaleLabels**](AdminApi.md#adminControllerScaleLabels) | **GET** /v1/admin/scale/labels | 标签映射（按部位分组，只读） |
| [**adminControllerScaleVersion**](AdminApi.md#adminControllerScaleVersion) | **GET** /v1/admin/scale/versions/{version} | 量表版本详情（只读，题目按 seq 升序） |
| [**adminControllerScaleVersions**](AdminApi.md#adminControllerScaleVersions) | **GET** /v1/admin/scale/versions | 量表版本列表（只读；后台没有任何增删题/改计分的路由） |
| [**adminControllerSetRole**](AdminApi.md#adminControllerSetRole) | **PUT** /v1/admin/users/{userId}/role | 指派/变更/撤销后台角色（写审计，含前后值） |
| [**adminControllerUpdateScaleLabel**](AdminApi.md#adminControllerUpdateScaleLabel) | **PUT** /v1/admin/scale/questions/{seq}/label | 更新单题标签映射（部位/短语限定枚举，写审计含前后值） |
| [**adminControllerUsers**](AdminApi.md#adminControllerUsers) | **GET** /v1/admin/users | 用户列表（手机号服务端脱敏，不含健康内容） |


<a id="adminControllerAuditLogs"></a>
# **adminControllerAuditLogs**
> AuditLogListDto adminControllerAuditLogs()

审计日志查询/导出（按时间倒序，只读）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AuditLogListDto = apiInstance.adminControllerAuditLogs()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAuditLogs")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAuditLogs")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AuditLogListDto**](AuditLogListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerMe"></a>
# **adminControllerMe**
> AdminMeDto adminControllerMe()

当前后台账号的角色与权限位（未分配角色 403）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AdminMeDto = apiInstance.adminControllerMe()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerMe")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerMe")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AdminMeDto**](AdminMeDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerRoles"></a>
# **adminControllerRoles**
> RolesResponseDto adminControllerRoles()

角色权限矩阵（后台菜单与权限页复用同一份）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : RolesResponseDto = apiInstance.adminControllerRoles()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerRoles")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerRoles")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**RolesResponseDto**](RolesResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerScaleLabels"></a>
# **adminControllerScaleLabels**
> LabelGroupsDto adminControllerScaleLabels()

标签映射（按部位分组，只读）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : LabelGroupsDto = apiInstance.adminControllerScaleLabels()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerScaleLabels")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerScaleLabels")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**LabelGroupsDto**](LabelGroupsDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerScaleVersion"></a>
# **adminControllerScaleVersion**
> ScaleVersionDetailDto adminControllerScaleVersion(version)

量表版本详情（只读，题目按 seq 升序）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val version : kotlin.String = version_example // kotlin.String | 
try {
    val result : ScaleVersionDetailDto = apiInstance.adminControllerScaleVersion(version)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerScaleVersion")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerScaleVersion")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **version** | **kotlin.String**|  | |

### Return type

[**ScaleVersionDetailDto**](ScaleVersionDetailDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerScaleVersions"></a>
# **adminControllerScaleVersions**
> ScaleVersionListDto adminControllerScaleVersions()

量表版本列表（只读；后台没有任何增删题/改计分的路由）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ScaleVersionListDto = apiInstance.adminControllerScaleVersions()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerScaleVersions")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerScaleVersions")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ScaleVersionListDto**](ScaleVersionListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerSetRole"></a>
# **adminControllerSetRole**
> RoleAssignmentResponseDto adminControllerSetRole(userId)

指派/变更/撤销后台角色（写审计，含前后值）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val userId : kotlin.String = userId_example // kotlin.String | 
try {
    val result : RoleAssignmentResponseDto = apiInstance.adminControllerSetRole(userId)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerSetRole")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerSetRole")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **userId** | **kotlin.String**|  | |

### Return type

[**RoleAssignmentResponseDto**](RoleAssignmentResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerUpdateScaleLabel"></a>
# **adminControllerUpdateScaleLabel**
> LabelUpdateResponseDto adminControllerUpdateScaleLabel(seq)

更新单题标签映射（部位/短语限定枚举，写审计含前后值）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val seq : kotlin.String = seq_example // kotlin.String | 
try {
    val result : LabelUpdateResponseDto = apiInstance.adminControllerUpdateScaleLabel(seq)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerUpdateScaleLabel")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerUpdateScaleLabel")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **seq** | **kotlin.String**|  | |

### Return type

[**LabelUpdateResponseDto**](LabelUpdateResponseDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerUsers"></a>
# **adminControllerUsers**
> AdminUserListDto adminControllerUsers()

用户列表（手机号服务端脱敏，不含健康内容）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AdminUserListDto = apiInstance.adminControllerUsers()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerUsers")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerUsers")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AdminUserListDto**](AdminUserListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

