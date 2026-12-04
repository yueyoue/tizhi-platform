
# SupplyProductDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **supplierId** | **kotlin.String** |  |  |
| **productId** | **kotlin.String** |  |  |
| **supplyPriceCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 供货价（分），不对外展示 |  |
| **availableStock** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **status** | [**inline**](#Status) |  |  |
| **qualificationKeys** | **kotlin.collections.List&lt;kotlin.String&gt;** |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **rejectReason** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | draft, submitted, approved, rejected |



