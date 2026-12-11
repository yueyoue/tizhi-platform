
# MetricsOverviewDtoClass

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **from** | **kotlin.String** | 统计区间起点（ISO） |  |
| **to** | **kotlin.String** | 统计区间终点（ISO） |  |
| **gmvCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | GMV（分）：已成交订单实付金额合计 |  |
| **orderCount** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 窗口内创建订单总数 |  |
| **paidOrderCount** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 支付订单数（有 paidAt） |  |
| **ordersByStatus** | [**kotlin.Any**](.md) | 各状态订单数 |  |
| **assessmentSessions** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 评测会话总数 |  |
| **submittedSessions** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 已提交评测会话数 |  |
| **assessmentCompletionRate** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 评测完成率（0–1） |  |
| **reportCompletionRate** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 报告完成率（0–1） |  |
| **funnel** | [**kotlin.collections.List&lt;FunnelStepDtoClass&gt;**](FunnelStepDtoClass.md) | 转化漏斗：浏览 → 下单 → 支付 |  |



