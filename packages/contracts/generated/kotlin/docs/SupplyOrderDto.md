
# SupplyOrderDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **supplyOrderNo** | **kotlin.String** |  |  |
| **supplierId** | **kotlin.String** |  |  |
| **supplyProductId** | **kotlin.String** |  |  |
| **productId** | **kotlin.String** |  |  |
| **productTitle** | **kotlin.String** |  |  |
| **quantity** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **supplyPriceCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **amountCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 采购金额（分），服务端按供货价快照 × 数量计算 |  |
| **status** | [**inline**](#Status) |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **carrier** | [**kotlin.Any**](.md) |  |  [optional] |
| **trackingNo** | [**kotlin.Any**](.md) |  |  [optional] |
| **shippedAt** | [**kotlin.Any**](.md) |  |  [optional] |
| **completedAt** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | created, shipped, completed, cancelled |



