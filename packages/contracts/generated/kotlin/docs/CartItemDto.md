
# CartItemDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **skuId** | **kotlin.String** |  |  |
| **productId** | **kotlin.String** |  |  |
| **productTitle** | **kotlin.String** |  |  |
| **spec** | **kotlin.String** | 规格组合 |  |
| **priceCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 单价（分）：一律服务端价，客户端价格不参与计算（S1） |  |
| **quantity** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **stock** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 当前库存 |  |
| **valid** | **kotlin.Boolean** | 是否可结算（下架/停用/无货/库存不足为 false） |  |
| **invalidReason** | [**inline**](#InvalidReason) | 失效原因，valid&#x3D;true 时为 null |  [optional] |


<a id="InvalidReason"></a>
## Enum: invalidReason
| Name | Value |
| ---- | ----- |
| invalidReason | product_not_on_sale, sku_disabled, out_of_stock, insufficient_stock |



