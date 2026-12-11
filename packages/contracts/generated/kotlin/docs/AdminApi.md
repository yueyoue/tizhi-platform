# AdminApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**adminAfterSaleControllerList**](AdminApi.md#adminAfterSaleControllerList) | **GET** /v1/admin/after-sales | 后台售后列表（状态/类型筛选 + 分页） |
| [**adminAfterSaleControllerReview**](AdminApi.md#adminAfterSaleControllerReview) | **POST** /v1/admin/after-sales/{id}/review | 审核售后（approve 触发退款；reject 需填原因并回退订单状态） |
| [**adminContentControllerAttachProduct**](AdminApi.md#adminContentControllerAttachProduct) | **POST** /v1/admin/contents/{id}/products | 挂相关商品（仅食材科普内容；卡片只给名/规格/价） |
| [**adminContentControllerCreate**](AdminApi.md#adminContentControllerCreate) | **POST** /v1/admin/contents | 撰写内容（标题/摘要/正文过合规预检） |
| [**adminContentControllerList**](AdminApi.md#adminContentControllerList) | **GET** /v1/admin/contents | 内容列表（后台，按状态/栏目筛选） |
| [**adminContentControllerPublish**](AdminApi.md#adminContentControllerPublish) | **POST** /v1/admin/contents/{id}/publish | 发布（仅已复核内容；版本号递增并留痕） |
| [**adminContentControllerReview**](AdminApi.md#adminContentControllerReview) | **POST** /v1/admin/contents/{id}/review | 人工复核（approve 标记审核人；reject 需原因） |
| [**adminContentControllerSubmit**](AdminApi.md#adminContentControllerSubmit) | **POST** /v1/admin/contents/{id}/submit | 提交复核 |
| [**adminContentControllerVersions**](AdminApi.md#adminContentControllerVersions) | **GET** /v1/admin/contents/{id}/versions | 版本留痕（作者/审核人/时间） |
| [**adminControllerAdminReport**](AdminApi.md#adminControllerAdminReport) | **GET** /v1/admin/reports/{id} | 后台快照明细（含 HTML 与作答明细；写读审计） |
| [**adminControllerAdminReports**](AdminApi.md#adminControllerAdminReports) | **GET** /v1/admin/reports | 后台快照检索（手机号脱敏、列表不含 HTML；写读审计） |
| [**adminControllerAdviceVersion**](AdminApi.md#adminControllerAdviceVersion) | **GET** /v1/admin/advice/versions/{version} | 建议库版本明细（条目 + 食材名） |
| [**adminControllerAdviceVersions**](AdminApi.md#adminControllerAdviceVersions) | **GET** /v1/admin/advice/versions | 建议库版本列表（含 draft） |
| [**adminControllerAiHealth**](AdminApi.md#adminControllerAiHealth) | **GET** /v1/admin/ai/health | AI 网关健康度（近 7 日调用/缓存命中/降级率） |
| [**adminControllerAiInvocations**](AdminApi.md#adminControllerAiInvocations) | **GET** /v1/admin/ai/invocations | AI 调用留痕（system_admin 专用；6 个月保留） |
| [**adminControllerAiPrompt**](AdminApi.md#adminControllerAiPrompt) | **GET** /v1/admin/ai/prompts/{version} | AI 提示词版本明细（含 checksum） |
| [**adminControllerAiPrompts**](AdminApi.md#adminControllerAiPrompts) | **GET** /v1/admin/ai/prompts | AI 提示词版本列表（含 draft，只读） |
| [**adminControllerAuditLogs**](AdminApi.md#adminControllerAuditLogs) | **GET** /v1/admin/audit-logs | 审计日志查询/导出（按时间倒序，只读） |
| [**adminControllerCreateAdviceEntry**](AdminApi.md#adminControllerCreateAdviceEntry) | **POST** /v1/admin/advice/entries | 新建建议条目（食材必须来自白名单；写审计） |
| [**adminControllerCreateAdviceVersion**](AdminApi.md#adminControllerCreateAdviceVersion) | **POST** /v1/admin/advice/versions | 新建建议库版本（draft） |
| [**adminControllerCreateAiPrompt**](AdminApi.md#adminControllerCreateAiPrompt) | **POST** /v1/admin/ai/prompts | 新建 AI 提示词（draft；占位符仅允许 conclusion/advice/ageBand） |
| [**adminControllerCreateReportTemplate**](AdminApi.md#adminControllerCreateReportTemplate) | **POST** /v1/admin/report-templates | 新建报告模板（draft；layout 只允许版式字段） |
| [**adminControllerLabelPhrases**](AdminApi.md#adminControllerLabelPhrases) | **GET** /v1/admin/scale/phrases | 标签短语库（映射配置下拉选项，只读） |
| [**adminControllerMe**](AdminApi.md#adminControllerMe) | **GET** /v1/admin/me | 当前后台账号的角色与权限位（未分配角色 403） |
| [**adminControllerPublishAdviceVersion**](AdminApi.md#adminControllerPublishAdviceVersion) | **POST** /v1/admin/advice/versions/{version}/publish | 发布建议库版本（计算指纹并冻结） |
| [**adminControllerPublishAiPrompt**](AdminApi.md#adminControllerPublishAiPrompt) | **POST** /v1/admin/ai/prompts/{version}/publish | 发布 AI 提示词（重算 checksum 并冻结） |
| [**adminControllerPublishReportTemplate**](AdminApi.md#adminControllerPublishReportTemplate) | **POST** /v1/admin/report-templates/{version}/publish | 发布报告模板（计算版式指纹并冻结） |
| [**adminControllerPurgeAiCache**](AdminApi.md#adminControllerPurgeAiCache) | **DELETE** /v1/admin/ai/cache | 清理 AI 结果缓存（默认只清过期；all&#x3D;true 清全量） |
| [**adminControllerReportTemplate**](AdminApi.md#adminControllerReportTemplate) | **GET** /v1/admin/report-templates/{version} | 报告模板版本明细（版式参数 + 版式指纹） |
| [**adminControllerReportTemplates**](AdminApi.md#adminControllerReportTemplates) | **GET** /v1/admin/report-templates | 报告模板版本列表（含 draft，只读） |
| [**adminControllerRoles**](AdminApi.md#adminControllerRoles) | **GET** /v1/admin/roles | 角色权限矩阵（后台菜单与权限页复用同一份） |
| [**adminControllerScaleLabels**](AdminApi.md#adminControllerScaleLabels) | **GET** /v1/admin/scale/labels | 标签映射（按部位分组，只读） |
| [**adminControllerScaleVersion**](AdminApi.md#adminControllerScaleVersion) | **GET** /v1/admin/scale/versions/{version} | 量表版本详情（只读，题目按 seq 升序） |
| [**adminControllerScaleVersions**](AdminApi.md#adminControllerScaleVersions) | **GET** /v1/admin/scale/versions | 量表版本列表（只读；后台没有任何增删题/改计分的路由） |
| [**adminControllerSetRole**](AdminApi.md#adminControllerSetRole) | **PUT** /v1/admin/users/{userId}/role | 指派/变更/撤销后台角色（写审计，含前后值） |
| [**adminControllerUpdateAdviceEntry**](AdminApi.md#adminControllerUpdateAdviceEntry) | **PUT** /v1/admin/advice/entries/{id} | 修改建议条目（仅 draft 版本；写审计含前后值） |
| [**adminControllerUpdateScaleLabel**](AdminApi.md#adminControllerUpdateScaleLabel) | **PUT** /v1/admin/scale/questions/{seq}/label | 更新单题标签映射（部位/短语限定枚举，写审计含前后值） |
| [**adminControllerUsers**](AdminApi.md#adminControllerUsers) | **GET** /v1/admin/users | 用户列表（手机号服务端脱敏，不含健康内容） |
| [**adminFeatureSwitchControllerList**](AdminApi.md#adminFeatureSwitchControllerList) | **GET** /v1/admin/feature-switches | 四模式开关状态 |
| [**adminFeatureSwitchControllerUpdate**](AdminApi.md#adminFeatureSwitchControllerUpdate) | **PUT** /v1/admin/feature-switches/{key} | 切换单个模式开关 |
| [**adminOrderControllerDetail**](AdminApi.md#adminOrderControllerDetail) | **GET** /v1/admin/orders/{id} | 后台订单详情（条目快照/金额/收货快照） |
| [**adminOrderControllerList**](AdminApi.md#adminOrderControllerList) | **GET** /v1/admin/orders | 后台订单列表（状态/订单号/收货人检索 + 分页） |
| [**adminOrderControllerTransition**](AdminApi.md#adminOrderControllerTransition) | **POST** /v1/admin/orders/{id}/status | 订单状态流转（白名单校验；非法跳转 409） |
| [**adminPaymentControllerReconcile**](AdminApi.md#adminPaymentControllerReconcile) | **POST** /v1/admin/payments/reconcile | 支付日对账（不传日期默认今天，Asia/Shanghai） |
| [**adminReviewControllerList**](AdminApi.md#adminReviewControllerList) | **GET** /v1/admin/reviews | 评价列表（按商品/用户/隐藏状态筛选） |
| [**adminReviewControllerReply**](AdminApi.md#adminReviewControllerReply) | **POST** /v1/admin/reviews/{id}/reply | 商家回复（过合规引擎；命中即拒） |
| [**adminReviewControllerSetHidden**](AdminApi.md#adminReviewControllerSetHidden) | **POST** /v1/admin/reviews/{id}/hidden | 隐藏/恢复评价（前台列表只展示未隐藏） |
| [**adminShipmentControllerList**](AdminApi.md#adminShipmentControllerList) | **GET** /v1/admin/orders/{id}/shipments | 按订单查发货单（单商户整单发货，通常 1 条） |
| [**adminShipmentControllerShip**](AdminApi.md#adminShipmentControllerShip) | **POST** /v1/admin/orders/{id}/ship | 发货（仅已支付订单；创建发货单并推进订单已发货） |
| [**adminSupplyControllerCompleteOrder**](AdminApi.md#adminSupplyControllerCompleteOrder) | **POST** /v1/admin/supply/orders/{id}/complete | 确认供货单完成（仅已发货，进入结算周期） |
| [**adminSupplyControllerCreateOrder**](AdminApi.md#adminSupplyControllerCreateOrder) | **POST** /v1/admin/supply/orders | 创建采购供货单（供货价快照，扣可供库存） |
| [**adminSupplyControllerCreateSettlement**](AdminApi.md#adminSupplyControllerCreateSettlement) | **POST** /v1/admin/supply/settlements | 生成结算单（金额按周期内完成供货单服务端汇总） |
| [**adminSupplyControllerOrders**](AdminApi.md#adminSupplyControllerOrders) | **GET** /v1/admin/supply/orders | 供货单列表 |
| [**adminSupplyControllerProducts**](AdminApi.md#adminSupplyControllerProducts) | **GET** /v1/admin/supply/products | 供货商品列表（平台审核视角） |
| [**adminSupplyControllerReview**](AdminApi.md#adminSupplyControllerReview) | **POST** /v1/admin/supply/products/{id}/review | 审核供货商品（approve / reject 需原因） |
| [**adminSupplyControllerSettlements**](AdminApi.md#adminSupplyControllerSettlements) | **GET** /v1/admin/supply/settlements | 结算单列表 |
| [**catalogControllerCreateCategory**](AdminApi.md#catalogControllerCreateCategory) | **POST** /v1/admin/product-categories | 新建分类（名称写入过合规引擎，S5） |
| [**catalogControllerCreateTag**](AdminApi.md#catalogControllerCreateTag) | **POST** /v1/admin/product-tags | 新建标签（7 类客观属性；名称命中功效词即拒，S5） |
| [**catalogControllerListCategories**](AdminApi.md#catalogControllerListCategories) | **GET** /v1/admin/product-categories | 分类列表（扁平返回，含 parentId，由前端组树） |
| [**catalogControllerListTags**](AdminApi.md#catalogControllerListTags) | **GET** /v1/admin/product-tags | 标签库列表（按类型/关键字过滤） |
| [**catalogControllerRemoveCategory**](AdminApi.md#catalogControllerRemoveCategory) | **DELETE** /v1/admin/product-categories/{id} | 删除分类（有子分类或商品占用时报 409） |
| [**catalogControllerRemoveTag**](AdminApi.md#catalogControllerRemoveTag) | **DELETE** /v1/admin/product-tags/{id} | 删除标签（已挂在商品上时报 409） |
| [**catalogControllerUpdateCategory**](AdminApi.md#catalogControllerUpdateCategory) | **PUT** /v1/admin/product-categories/{id} | 更新分类（改名重新过合规；不允许挂到自己的子分类下） |
| [**catalogControllerUpdateTag**](AdminApi.md#catalogControllerUpdateTag) | **PUT** /v1/admin/product-tags/{id} | 更新标签（改名重新过合规） |
| [**complianceAdminControllerHits**](AdminApi.md#complianceAdminControllerHits) | **GET** /v1/admin/compliance/hits | 命中日志（按场景/规则/业务对象过滤，只读、不存原文） |
| [**complianceAdminControllerRules**](AdminApi.md#complianceAdminControllerRules) | **GET** /v1/admin/compliance/rules | 合规规则目录（规则 ID / 适用场景 / 规则集版本与指纹，只读） |
| [**complianceAdminControllerStats**](AdminApi.md#complianceAdminControllerStats) | **GET** /v1/admin/compliance/stats | 拦截统计（窗口内按规则/按场景的命中数） |
| [**metricsControllerOverview**](AdminApi.md#metricsControllerOverview) | **GET** /v1/admin/metrics/overview | 经营看板：GMV/订单/评测完成率/转化漏斗（system:read） |
| [**observabilityAdminControllerErrors**](AdminApi.md#observabilityAdminControllerErrors) | **GET** /v1/admin/observability/errors | 错误上报列表（system:read） |
| [**observabilityAdminControllerSnapshot**](AdminApi.md#observabilityAdminControllerSnapshot) | **GET** /v1/admin/observability/metrics | 运行时关键指标：请求量/错误率/延迟/P95（system:read） |
| [**productControllerAddImage**](AdminApi.md#productControllerAddImage) | **POST** /v1/admin/products/{id}/images | 上传商品图片（Base64 JSON；类型白名单 + 魔数校验 + 5MB 上限，S6） |
| [**productControllerCreate**](AdminApi.md#productControllerCreate) | **POST** /v1/admin/products | 新建商品（标题/卖点/详情/属性值过合规引擎，S5） |
| [**productControllerCreateSku**](AdminApi.md#productControllerCreateSku) | **POST** /v1/admin/products/{id}/skus | 新增 SKU（规格组合在商品内唯一，重复报 409） |
| [**productControllerGet**](AdminApi.md#productControllerGet) | **GET** /v1/admin/products/{id} | 商品详情（含 SKU 与图片签名 URL） |
| [**productControllerList**](AdminApi.md#productControllerList) | **GET** /v1/admin/products | 商品列表（按状态/关键字过滤，分页） |
| [**productControllerRemove**](AdminApi.md#productControllerRemove) | **DELETE** /v1/admin/products/{id} | 删除商品（在售商品需先下架；级联删除 SKU，尽力清理图片） |
| [**productControllerRemoveImage**](AdminApi.md#productControllerRemoveImage) | **DELETE** /v1/admin/products/{id}/images | 删除商品图片（key 走 query；对象存储尽力清理） |
| [**productControllerRemoveSku**](AdminApi.md#productControllerRemoveSku) | **DELETE** /v1/admin/products/{id}/skus/{skuId} | 删除 SKU |
| [**productControllerSetTaxonomy**](AdminApi.md#productControllerSetTaxonomy) | **PUT** /v1/admin/products/{id}/taxonomy | 设置商品分类与客观属性标签（T3.2；标签整体替换） |
| [**productControllerUpdate**](AdminApi.md#productControllerUpdate) | **PUT** /v1/admin/products/{id} | 更新商品（上架需至少一个启用 SKU；文案过合规引擎） |
| [**productControllerUpdateSku**](AdminApi.md#productControllerUpdateSku) | **PUT** /v1/admin/products/{id}/skus/{skuId} | 更新 SKU（价格为整数分，服务端唯一写入口，S1） |


<a id="adminAfterSaleControllerList"></a>
# **adminAfterSaleControllerList**
> AfterSaleListDto adminAfterSaleControllerList(status, type, orderId, limit, offset)

后台售后列表（状态/类型筛选 + 分页）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val status : kotlin.String = status_example // kotlin.String | 
val type : kotlin.String = type_example // kotlin.String | 
val orderId : kotlin.String = orderId_example // kotlin.String | 
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
try {
    val result : AfterSaleListDto = apiInstance.adminAfterSaleControllerList(status, type, orderId, limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminAfterSaleControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminAfterSaleControllerList")
    e.printStackTrace()
}
```

### Parameters
| **status** | **kotlin.String**|  | |
| **type** | **kotlin.String**|  | |
| **orderId** | **kotlin.String**|  | |
| **limit** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**|  | |

### Return type

[**AfterSaleListDto**](AfterSaleListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminAfterSaleControllerReview"></a>
# **adminAfterSaleControllerReview**
> AfterSaleDto adminAfterSaleControllerReview(id)

审核售后（approve 触发退款；reject 需填原因并回退订单状态）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AfterSaleDto = apiInstance.adminAfterSaleControllerReview(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminAfterSaleControllerReview")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminAfterSaleControllerReview")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AfterSaleDto**](AfterSaleDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminContentControllerAttachProduct"></a>
# **adminContentControllerAttachProduct**
> adminContentControllerAttachProduct(id)

挂相关商品（仅食材科普内容；卡片只给名/规格/价）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    apiInstance.adminContentControllerAttachProduct(id)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminContentControllerAttachProduct")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminContentControllerAttachProduct")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

null (empty response body)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: Not defined

<a id="adminContentControllerCreate"></a>
# **adminContentControllerCreate**
> ContentDto adminContentControllerCreate()

撰写内容（标题/摘要/正文过合规预检）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ContentDto = apiInstance.adminContentControllerCreate()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminContentControllerCreate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminContentControllerCreate")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ContentDto**](ContentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminContentControllerList"></a>
# **adminContentControllerList**
> ContentListDto adminContentControllerList(status, category, limit, offset)

内容列表（后台，按状态/栏目筛选）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val status : kotlin.String = status_example // kotlin.String | 
val category : kotlin.String = category_example // kotlin.String | 
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
try {
    val result : ContentListDto = apiInstance.adminContentControllerList(status, category, limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminContentControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminContentControllerList")
    e.printStackTrace()
}
```

### Parameters
| **status** | **kotlin.String**|  | |
| **category** | **kotlin.String**|  | |
| **limit** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**|  | |

### Return type

[**ContentListDto**](ContentListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminContentControllerPublish"></a>
# **adminContentControllerPublish**
> ContentDto adminContentControllerPublish(id)

发布（仅已复核内容；版本号递增并留痕）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ContentDto = apiInstance.adminContentControllerPublish(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminContentControllerPublish")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminContentControllerPublish")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ContentDto**](ContentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminContentControllerReview"></a>
# **adminContentControllerReview**
> ContentDto adminContentControllerReview(id)

人工复核（approve 标记审核人；reject 需原因）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ContentDto = apiInstance.adminContentControllerReview(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminContentControllerReview")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminContentControllerReview")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ContentDto**](ContentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminContentControllerSubmit"></a>
# **adminContentControllerSubmit**
> ContentDto adminContentControllerSubmit(id)

提交复核

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ContentDto = apiInstance.adminContentControllerSubmit(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminContentControllerSubmit")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminContentControllerSubmit")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ContentDto**](ContentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminContentControllerVersions"></a>
# **adminContentControllerVersions**
> ContentVersionListDto adminContentControllerVersions(id)

版本留痕（作者/审核人/时间）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ContentVersionListDto = apiInstance.adminContentControllerVersions(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminContentControllerVersions")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminContentControllerVersions")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ContentVersionListDto**](ContentVersionListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerAdminReport"></a>
# **adminControllerAdminReport**
> AdminReportDetailDto adminControllerAdminReport(id)

后台快照明细（含 HTML 与作答明细；写读审计）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AdminReportDetailDto = apiInstance.adminControllerAdminReport(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAdminReport")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAdminReport")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AdminReportDetailDto**](AdminReportDetailDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerAdminReports"></a>
# **adminControllerAdminReports**
> AdminReportListDto adminControllerAdminReports()

后台快照检索（手机号脱敏、列表不含 HTML；写读审计）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AdminReportListDto = apiInstance.adminControllerAdminReports()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAdminReports")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAdminReports")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AdminReportListDto**](AdminReportListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerAdviceVersion"></a>
# **adminControllerAdviceVersion**
> AdviceVersionDetailDto adminControllerAdviceVersion(version)

建议库版本明细（条目 + 食材名）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val version : kotlin.String = version_example // kotlin.String | 
try {
    val result : AdviceVersionDetailDto = apiInstance.adminControllerAdviceVersion(version)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAdviceVersion")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAdviceVersion")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **version** | **kotlin.String**|  | |

### Return type

[**AdviceVersionDetailDto**](AdviceVersionDetailDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerAdviceVersions"></a>
# **adminControllerAdviceVersions**
> AdviceVersionListDto adminControllerAdviceVersions()

建议库版本列表（含 draft）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AdviceVersionListDto = apiInstance.adminControllerAdviceVersions()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAdviceVersions")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAdviceVersions")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AdviceVersionListDto**](AdviceVersionListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerAiHealth"></a>
# **adminControllerAiHealth**
> AiHealthDto adminControllerAiHealth()

AI 网关健康度（近 7 日调用/缓存命中/降级率）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AiHealthDto = apiInstance.adminControllerAiHealth()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAiHealth")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAiHealth")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AiHealthDto**](AiHealthDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerAiInvocations"></a>
# **adminControllerAiInvocations**
> AiInvocationListDto adminControllerAiInvocations(status, promptVersion, limit, offset)

AI 调用留痕（system_admin 专用；6 个月保留）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val status : kotlin.String = status_example // kotlin.String | 
val promptVersion : kotlin.String = promptVersion_example // kotlin.String | 
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
try {
    val result : AiInvocationListDto = apiInstance.adminControllerAiInvocations(status, promptVersion, limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAiInvocations")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAiInvocations")
    e.printStackTrace()
}
```

### Parameters
| **status** | **kotlin.String**|  | |
| **promptVersion** | **kotlin.String**|  | |
| **limit** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**|  | |

### Return type

[**AiInvocationListDto**](AiInvocationListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerAiPrompt"></a>
# **adminControllerAiPrompt**
> AiPromptDto adminControllerAiPrompt(version)

AI 提示词版本明细（含 checksum）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val version : kotlin.String = version_example // kotlin.String | 
try {
    val result : AiPromptDto = apiInstance.adminControllerAiPrompt(version)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAiPrompt")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAiPrompt")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **version** | **kotlin.String**|  | |

### Return type

[**AiPromptDto**](AiPromptDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerAiPrompts"></a>
# **adminControllerAiPrompts**
> AiPromptListDto adminControllerAiPrompts()

AI 提示词版本列表（含 draft，只读）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AiPromptListDto = apiInstance.adminControllerAiPrompts()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerAiPrompts")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerAiPrompts")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AiPromptListDto**](AiPromptListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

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

<a id="adminControllerCreateAdviceEntry"></a>
# **adminControllerCreateAdviceEntry**
> AdviceEntryDto adminControllerCreateAdviceEntry()

新建建议条目（食材必须来自白名单；写审计）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AdviceEntryDto = apiInstance.adminControllerCreateAdviceEntry()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerCreateAdviceEntry")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerCreateAdviceEntry")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AdviceEntryDto**](AdviceEntryDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerCreateAdviceVersion"></a>
# **adminControllerCreateAdviceVersion**
> AdviceVersionDto adminControllerCreateAdviceVersion()

新建建议库版本（draft）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AdviceVersionDto = apiInstance.adminControllerCreateAdviceVersion()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerCreateAdviceVersion")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerCreateAdviceVersion")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AdviceVersionDto**](AdviceVersionDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerCreateAiPrompt"></a>
# **adminControllerCreateAiPrompt**
> AiPromptDto adminControllerCreateAiPrompt()

新建 AI 提示词（draft；占位符仅允许 conclusion/advice/ageBand）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : AiPromptDto = apiInstance.adminControllerCreateAiPrompt()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerCreateAiPrompt")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerCreateAiPrompt")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AiPromptDto**](AiPromptDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerCreateReportTemplate"></a>
# **adminControllerCreateReportTemplate**
> ReportTemplateDto adminControllerCreateReportTemplate()

新建报告模板（draft；layout 只允许版式字段）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ReportTemplateDto = apiInstance.adminControllerCreateReportTemplate()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerCreateReportTemplate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerCreateReportTemplate")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ReportTemplateDto**](ReportTemplateDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerLabelPhrases"></a>
# **adminControllerLabelPhrases**
> LabelPhraseListDto adminControllerLabelPhrases()

标签短语库（映射配置下拉选项，只读）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : LabelPhraseListDto = apiInstance.adminControllerLabelPhrases()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerLabelPhrases")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerLabelPhrases")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**LabelPhraseListDto**](LabelPhraseListDto.md)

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

<a id="adminControllerPublishAdviceVersion"></a>
# **adminControllerPublishAdviceVersion**
> AdviceVersionDto adminControllerPublishAdviceVersion(version)

发布建议库版本（计算指纹并冻结）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val version : kotlin.String = version_example // kotlin.String | 
try {
    val result : AdviceVersionDto = apiInstance.adminControllerPublishAdviceVersion(version)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerPublishAdviceVersion")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerPublishAdviceVersion")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **version** | **kotlin.String**|  | |

### Return type

[**AdviceVersionDto**](AdviceVersionDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerPublishAiPrompt"></a>
# **adminControllerPublishAiPrompt**
> AiPromptDto adminControllerPublishAiPrompt(version)

发布 AI 提示词（重算 checksum 并冻结）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val version : kotlin.String = version_example // kotlin.String | 
try {
    val result : AiPromptDto = apiInstance.adminControllerPublishAiPrompt(version)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerPublishAiPrompt")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerPublishAiPrompt")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **version** | **kotlin.String**|  | |

### Return type

[**AiPromptDto**](AiPromptDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerPublishReportTemplate"></a>
# **adminControllerPublishReportTemplate**
> ReportTemplateDto adminControllerPublishReportTemplate(version)

发布报告模板（计算版式指纹并冻结）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val version : kotlin.String = version_example // kotlin.String | 
try {
    val result : ReportTemplateDto = apiInstance.adminControllerPublishReportTemplate(version)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerPublishReportTemplate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerPublishReportTemplate")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **version** | **kotlin.String**|  | |

### Return type

[**ReportTemplateDto**](ReportTemplateDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerPurgeAiCache"></a>
# **adminControllerPurgeAiCache**
> AiCachePurgeDto adminControllerPurgeAiCache(all)

清理 AI 结果缓存（默认只清过期；all&#x3D;true 清全量）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val all : kotlin.String = all_example // kotlin.String | 
try {
    val result : AiCachePurgeDto = apiInstance.adminControllerPurgeAiCache(all)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerPurgeAiCache")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerPurgeAiCache")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **all** | **kotlin.String**|  | |

### Return type

[**AiCachePurgeDto**](AiCachePurgeDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerReportTemplate"></a>
# **adminControllerReportTemplate**
> ReportTemplateDto adminControllerReportTemplate(version)

报告模板版本明细（版式参数 + 版式指纹）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val version : kotlin.String = version_example // kotlin.String | 
try {
    val result : ReportTemplateDto = apiInstance.adminControllerReportTemplate(version)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerReportTemplate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerReportTemplate")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **version** | **kotlin.String**|  | |

### Return type

[**ReportTemplateDto**](ReportTemplateDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminControllerReportTemplates"></a>
# **adminControllerReportTemplates**
> ReportTemplateListDto adminControllerReportTemplates()

报告模板版本列表（含 draft，只读）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ReportTemplateListDto = apiInstance.adminControllerReportTemplates()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerReportTemplates")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerReportTemplates")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ReportTemplateListDto**](ReportTemplateListDto.md)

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

<a id="adminControllerUpdateAdviceEntry"></a>
# **adminControllerUpdateAdviceEntry**
> AdviceEntryUpdateResponseDto adminControllerUpdateAdviceEntry(id)

修改建议条目（仅 draft 版本；写审计含前后值）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : AdviceEntryUpdateResponseDto = apiInstance.adminControllerUpdateAdviceEntry(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminControllerUpdateAdviceEntry")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminControllerUpdateAdviceEntry")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**AdviceEntryUpdateResponseDto**](AdviceEntryUpdateResponseDto.md)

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

<a id="adminFeatureSwitchControllerList"></a>
# **adminFeatureSwitchControllerList**
> FeatureSwitchListDto adminFeatureSwitchControllerList()

四模式开关状态

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : FeatureSwitchListDto = apiInstance.adminFeatureSwitchControllerList()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminFeatureSwitchControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminFeatureSwitchControllerList")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**FeatureSwitchListDto**](FeatureSwitchListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminFeatureSwitchControllerUpdate"></a>
# **adminFeatureSwitchControllerUpdate**
> adminFeatureSwitchControllerUpdate(key)

切换单个模式开关

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val key : kotlin.String = key_example // kotlin.String | 
try {
    apiInstance.adminFeatureSwitchControllerUpdate(key)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminFeatureSwitchControllerUpdate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminFeatureSwitchControllerUpdate")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **key** | **kotlin.String**|  | |

### Return type

null (empty response body)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: Not defined

<a id="adminOrderControllerDetail"></a>
# **adminOrderControllerDetail**
> OrderDto adminOrderControllerDetail(id)

后台订单详情（条目快照/金额/收货快照）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : OrderDto = apiInstance.adminOrderControllerDetail(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminOrderControllerDetail")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminOrderControllerDetail")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**OrderDto**](OrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminOrderControllerList"></a>
# **adminOrderControllerList**
> OrderListDto adminOrderControllerList(status, keyword, limit, offset)

后台订单列表（状态/订单号/收货人检索 + 分页）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val status : kotlin.String = status_example // kotlin.String | 
val keyword : kotlin.String = keyword_example // kotlin.String | 
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
try {
    val result : OrderListDto = apiInstance.adminOrderControllerList(status, keyword, limit, offset)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminOrderControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminOrderControllerList")
    e.printStackTrace()
}
```

### Parameters
| **status** | **kotlin.String**|  | |
| **keyword** | **kotlin.String**|  | |
| **limit** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **offset** | **kotlin.String**|  | |

### Return type

[**OrderListDto**](OrderListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminOrderControllerTransition"></a>
# **adminOrderControllerTransition**
> OrderDto adminOrderControllerTransition(id)

订单状态流转（白名单校验；非法跳转 409）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : OrderDto = apiInstance.adminOrderControllerTransition(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminOrderControllerTransition")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminOrderControllerTransition")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**OrderDto**](OrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminPaymentControllerReconcile"></a>
# **adminPaymentControllerReconcile**
> PaymentReconcileResultDto adminPaymentControllerReconcile()

支付日对账（不传日期默认今天，Asia/Shanghai）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : PaymentReconcileResultDto = apiInstance.adminPaymentControllerReconcile()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminPaymentControllerReconcile")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminPaymentControllerReconcile")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**PaymentReconcileResultDto**](PaymentReconcileResultDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminReviewControllerList"></a>
# **adminReviewControllerList**
> ReviewListDto adminReviewControllerList(limit, offset, hidden, productId, userId)

评价列表（按商品/用户/隐藏状态筛选）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val limit : kotlin.String = limit_example // kotlin.String | 
val offset : kotlin.String = offset_example // kotlin.String | 
val hidden : kotlin.String = hidden_example // kotlin.String | 
val productId : kotlin.String = productId_example // kotlin.String | 
val userId : kotlin.String = userId_example // kotlin.String | 
try {
    val result : ReviewListDto = apiInstance.adminReviewControllerList(limit, offset, hidden, productId, userId)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminReviewControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminReviewControllerList")
    e.printStackTrace()
}
```

### Parameters
| **limit** | **kotlin.String**|  | |
| **offset** | **kotlin.String**|  | |
| **hidden** | **kotlin.String**|  | |
| **productId** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **userId** | **kotlin.String**|  | |

### Return type

[**ReviewListDto**](ReviewListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminReviewControllerReply"></a>
# **adminReviewControllerReply**
> ReviewDto adminReviewControllerReply(id)

商家回复（过合规引擎；命中即拒）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ReviewDto = apiInstance.adminReviewControllerReply(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminReviewControllerReply")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminReviewControllerReply")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ReviewDto**](ReviewDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminReviewControllerSetHidden"></a>
# **adminReviewControllerSetHidden**
> ReviewDto adminReviewControllerSetHidden(id)

隐藏/恢复评价（前台列表只展示未隐藏）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ReviewDto = apiInstance.adminReviewControllerSetHidden(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminReviewControllerSetHidden")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminReviewControllerSetHidden")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ReviewDto**](ReviewDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminShipmentControllerList"></a>
# **adminShipmentControllerList**
> ShipmentListDto adminShipmentControllerList(id)

按订单查发货单（单商户整单发货，通常 1 条）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ShipmentListDto = apiInstance.adminShipmentControllerList(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminShipmentControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminShipmentControllerList")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ShipmentListDto**](ShipmentListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminShipmentControllerShip"></a>
# **adminShipmentControllerShip**
> ShipmentDto adminShipmentControllerShip(id)

发货（仅已支付订单；创建发货单并推进订单已发货）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ShipmentDto = apiInstance.adminShipmentControllerShip(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminShipmentControllerShip")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminShipmentControllerShip")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ShipmentDto**](ShipmentDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminSupplyControllerCompleteOrder"></a>
# **adminSupplyControllerCompleteOrder**
> SupplyOrderDto adminSupplyControllerCompleteOrder(id)

确认供货单完成（仅已发货，进入结算周期）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : SupplyOrderDto = apiInstance.adminSupplyControllerCompleteOrder(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminSupplyControllerCompleteOrder")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminSupplyControllerCompleteOrder")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**SupplyOrderDto**](SupplyOrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminSupplyControllerCreateOrder"></a>
# **adminSupplyControllerCreateOrder**
> SupplyOrderDto adminSupplyControllerCreateOrder()

创建采购供货单（供货价快照，扣可供库存）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : SupplyOrderDto = apiInstance.adminSupplyControllerCreateOrder()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminSupplyControllerCreateOrder")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminSupplyControllerCreateOrder")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**SupplyOrderDto**](SupplyOrderDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminSupplyControllerCreateSettlement"></a>
# **adminSupplyControllerCreateSettlement**
> SettlementDto adminSupplyControllerCreateSettlement()

生成结算单（金额按周期内完成供货单服务端汇总）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : SettlementDto = apiInstance.adminSupplyControllerCreateSettlement()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminSupplyControllerCreateSettlement")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminSupplyControllerCreateSettlement")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**SettlementDto**](SettlementDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminSupplyControllerOrders"></a>
# **adminSupplyControllerOrders**
> SupplyOrderListDto adminSupplyControllerOrders(status, limit)

供货单列表

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val status : kotlin.String = status_example // kotlin.String | 
val limit : kotlin.String = limit_example // kotlin.String | 
try {
    val result : SupplyOrderListDto = apiInstance.adminSupplyControllerOrders(status, limit)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminSupplyControllerOrders")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminSupplyControllerOrders")
    e.printStackTrace()
}
```

### Parameters
| **status** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **limit** | **kotlin.String**|  | |

### Return type

[**SupplyOrderListDto**](SupplyOrderListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminSupplyControllerProducts"></a>
# **adminSupplyControllerProducts**
> SupplyProductListDto adminSupplyControllerProducts(status, limit)

供货商品列表（平台审核视角）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val status : kotlin.String = status_example // kotlin.String | 
val limit : kotlin.String = limit_example // kotlin.String | 
try {
    val result : SupplyProductListDto = apiInstance.adminSupplyControllerProducts(status, limit)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminSupplyControllerProducts")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminSupplyControllerProducts")
    e.printStackTrace()
}
```

### Parameters
| **status** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **limit** | **kotlin.String**|  | |

### Return type

[**SupplyProductListDto**](SupplyProductListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminSupplyControllerReview"></a>
# **adminSupplyControllerReview**
> SupplyProductDto adminSupplyControllerReview(id)

审核供货商品（approve / reject 需原因）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : SupplyProductDto = apiInstance.adminSupplyControllerReview(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminSupplyControllerReview")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminSupplyControllerReview")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**SupplyProductDto**](SupplyProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="adminSupplyControllerSettlements"></a>
# **adminSupplyControllerSettlements**
> SettlementListDto adminSupplyControllerSettlements(supplierId)

结算单列表

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val supplierId : kotlin.String = supplierId_example // kotlin.String | 
try {
    val result : SettlementListDto = apiInstance.adminSupplyControllerSettlements(supplierId)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#adminSupplyControllerSettlements")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#adminSupplyControllerSettlements")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **supplierId** | **kotlin.String**|  | |

### Return type

[**SettlementListDto**](SettlementListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="catalogControllerCreateCategory"></a>
# **catalogControllerCreateCategory**
> ProductCategoryDto catalogControllerCreateCategory()

新建分类（名称写入过合规引擎，S5）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ProductCategoryDto = apiInstance.catalogControllerCreateCategory()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#catalogControllerCreateCategory")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#catalogControllerCreateCategory")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ProductCategoryDto**](ProductCategoryDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="catalogControllerCreateTag"></a>
# **catalogControllerCreateTag**
> ProductTagDto catalogControllerCreateTag()

新建标签（7 类客观属性；名称命中功效词即拒，S5）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ProductTagDto = apiInstance.catalogControllerCreateTag()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#catalogControllerCreateTag")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#catalogControllerCreateTag")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ProductTagDto**](ProductTagDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="catalogControllerListCategories"></a>
# **catalogControllerListCategories**
> ProductCategoryListDto catalogControllerListCategories()

分类列表（扁平返回，含 parentId，由前端组树）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ProductCategoryListDto = apiInstance.catalogControllerListCategories()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#catalogControllerListCategories")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#catalogControllerListCategories")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ProductCategoryListDto**](ProductCategoryListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="catalogControllerListTags"></a>
# **catalogControllerListTags**
> ProductTagListDto catalogControllerListTags()

标签库列表（按类型/关键字过滤）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ProductTagListDto = apiInstance.catalogControllerListTags()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#catalogControllerListTags")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#catalogControllerListTags")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ProductTagListDto**](ProductTagListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="catalogControllerRemoveCategory"></a>
# **catalogControllerRemoveCategory**
> ProductCategoryDto catalogControllerRemoveCategory(id)

删除分类（有子分类或商品占用时报 409）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductCategoryDto = apiInstance.catalogControllerRemoveCategory(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#catalogControllerRemoveCategory")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#catalogControllerRemoveCategory")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductCategoryDto**](ProductCategoryDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="catalogControllerRemoveTag"></a>
# **catalogControllerRemoveTag**
> ProductTagDto catalogControllerRemoveTag(id)

删除标签（已挂在商品上时报 409）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductTagDto = apiInstance.catalogControllerRemoveTag(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#catalogControllerRemoveTag")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#catalogControllerRemoveTag")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductTagDto**](ProductTagDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="catalogControllerUpdateCategory"></a>
# **catalogControllerUpdateCategory**
> ProductCategoryDto catalogControllerUpdateCategory(id)

更新分类（改名重新过合规；不允许挂到自己的子分类下）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductCategoryDto = apiInstance.catalogControllerUpdateCategory(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#catalogControllerUpdateCategory")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#catalogControllerUpdateCategory")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductCategoryDto**](ProductCategoryDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="catalogControllerUpdateTag"></a>
# **catalogControllerUpdateTag**
> ProductTagDto catalogControllerUpdateTag(id)

更新标签（改名重新过合规）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductTagDto = apiInstance.catalogControllerUpdateTag(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#catalogControllerUpdateTag")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#catalogControllerUpdateTag")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductTagDto**](ProductTagDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="complianceAdminControllerHits"></a>
# **complianceAdminControllerHits**
> ComplianceHitLogListDto complianceAdminControllerHits()

命中日志（按场景/规则/业务对象过滤，只读、不存原文）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ComplianceHitLogListDto = apiInstance.complianceAdminControllerHits()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#complianceAdminControllerHits")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#complianceAdminControllerHits")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ComplianceHitLogListDto**](ComplianceHitLogListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="complianceAdminControllerRules"></a>
# **complianceAdminControllerRules**
> ComplianceRuleListDto complianceAdminControllerRules()

合规规则目录（规则 ID / 适用场景 / 规则集版本与指纹，只读）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ComplianceRuleListDto = apiInstance.complianceAdminControllerRules()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#complianceAdminControllerRules")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#complianceAdminControllerRules")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ComplianceRuleListDto**](ComplianceRuleListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="complianceAdminControllerStats"></a>
# **complianceAdminControllerStats**
> ComplianceStatsDto complianceAdminControllerStats()

拦截统计（窗口内按规则/按场景的命中数）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ComplianceStatsDto = apiInstance.complianceAdminControllerStats()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#complianceAdminControllerStats")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#complianceAdminControllerStats")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ComplianceStatsDto**](ComplianceStatsDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="metricsControllerOverview"></a>
# **metricsControllerOverview**
> MetricsOverviewDtoClass metricsControllerOverview()

经营看板：GMV/订单/评测完成率/转化漏斗（system:read）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : MetricsOverviewDtoClass = apiInstance.metricsControllerOverview()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#metricsControllerOverview")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#metricsControllerOverview")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**MetricsOverviewDtoClass**](MetricsOverviewDtoClass.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="observabilityAdminControllerErrors"></a>
# **observabilityAdminControllerErrors**
> ErrorEventsResponseDtoClass observabilityAdminControllerErrors()

错误上报列表（system:read）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ErrorEventsResponseDtoClass = apiInstance.observabilityAdminControllerErrors()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#observabilityAdminControllerErrors")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#observabilityAdminControllerErrors")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ErrorEventsResponseDtoClass**](ErrorEventsResponseDtoClass.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="observabilityAdminControllerSnapshot"></a>
# **observabilityAdminControllerSnapshot**
> MetricsSnapshotDtoClass observabilityAdminControllerSnapshot()

运行时关键指标：请求量/错误率/延迟/P95（system:read）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : MetricsSnapshotDtoClass = apiInstance.observabilityAdminControllerSnapshot()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#observabilityAdminControllerSnapshot")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#observabilityAdminControllerSnapshot")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**MetricsSnapshotDtoClass**](MetricsSnapshotDtoClass.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerAddImage"></a>
# **productControllerAddImage**
> ProductImageUploadResultDto productControllerAddImage(id)

上传商品图片（Base64 JSON；类型白名单 + 魔数校验 + 5MB 上限，S6）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductImageUploadResultDto = apiInstance.productControllerAddImage(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerAddImage")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerAddImage")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductImageUploadResultDto**](ProductImageUploadResultDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerCreate"></a>
# **productControllerCreate**
> ProductDto productControllerCreate()

新建商品（标题/卖点/详情/属性值过合规引擎，S5）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ProductDto = apiInstance.productControllerCreate()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerCreate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerCreate")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerCreateSku"></a>
# **productControllerCreateSku**
> ProductDto productControllerCreateSku(id)

新增 SKU（规格组合在商品内唯一，重复报 409）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductDto = apiInstance.productControllerCreateSku(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerCreateSku")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerCreateSku")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerGet"></a>
# **productControllerGet**
> ProductDto productControllerGet(id)

商品详情（含 SKU 与图片签名 URL）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductDto = apiInstance.productControllerGet(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerGet")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerGet")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerList"></a>
# **productControllerList**
> ProductListDto productControllerList()

商品列表（按状态/关键字过滤，分页）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
try {
    val result : ProductListDto = apiInstance.productControllerList()
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerList")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerList")
    e.printStackTrace()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ProductListDto**](ProductListDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerRemove"></a>
# **productControllerRemove**
> ProductDto productControllerRemove(id)

删除商品（在售商品需先下架；级联删除 SKU，尽力清理图片）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductDto = apiInstance.productControllerRemove(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerRemove")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerRemove")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerRemoveImage"></a>
# **productControllerRemoveImage**
> ProductDto productControllerRemoveImage(id, key)

删除商品图片（key 走 query；对象存储尽力清理）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
val key : kotlin.String = key_example // kotlin.String | 
try {
    val result : ProductDto = apiInstance.productControllerRemoveImage(id, key)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerRemoveImage")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerRemoveImage")
    e.printStackTrace()
}
```

### Parameters
| **id** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **key** | **kotlin.String**|  | |

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerRemoveSku"></a>
# **productControllerRemoveSku**
> ProductDto productControllerRemoveSku(id, skuId)

删除 SKU

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
val skuId : kotlin.String = skuId_example // kotlin.String | 
try {
    val result : ProductDto = apiInstance.productControllerRemoveSku(id, skuId)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerRemoveSku")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerRemoveSku")
    e.printStackTrace()
}
```

### Parameters
| **id** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **skuId** | **kotlin.String**|  | |

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerSetTaxonomy"></a>
# **productControllerSetTaxonomy**
> ProductDto productControllerSetTaxonomy(id)

设置商品分类与客观属性标签（T3.2；标签整体替换）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductDto = apiInstance.productControllerSetTaxonomy(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerSetTaxonomy")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerSetTaxonomy")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerUpdate"></a>
# **productControllerUpdate**
> ProductDto productControllerUpdate(id)

更新商品（上架需至少一个启用 SKU；文案过合规引擎）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
try {
    val result : ProductDto = apiInstance.productControllerUpdate(id)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerUpdate")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerUpdate")
    e.printStackTrace()
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.String**|  | |

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

<a id="productControllerUpdateSku"></a>
# **productControllerUpdateSku**
> ProductDto productControllerUpdateSku(id, skuId)

更新 SKU（价格为整数分，服务端唯一写入口，S1）

### Example
```kotlin
// Import classes:
//import org.openapitools.client.infrastructure.*
//import org.openapitools.client.models.*

val apiInstance = AdminApi()
val id : kotlin.String = id_example // kotlin.String | 
val skuId : kotlin.String = skuId_example // kotlin.String | 
try {
    val result : ProductDto = apiInstance.productControllerUpdateSku(id, skuId)
    println(result)
} catch (e: ClientException) {
    println("4xx response calling AdminApi#productControllerUpdateSku")
    e.printStackTrace()
} catch (e: ServerException) {
    println("5xx response calling AdminApi#productControllerUpdateSku")
    e.printStackTrace()
}
```

### Parameters
| **id** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **skuId** | **kotlin.String**|  | |

### Return type

[**ProductDto**](ProductDto.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

