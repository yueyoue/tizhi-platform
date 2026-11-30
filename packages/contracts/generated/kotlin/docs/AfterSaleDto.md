
# AfterSaleDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **afterSaleNo** | **kotlin.String** |  |  |
| **orderId** | **kotlin.String** |  |  |
| **type** | [**inline**](#Type) |  |  |
| **status** | [**inline**](#Status) |  |  |
| **reason** | **kotlin.String** |  |  |
| **amountCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 申请退款金额（分），服务端计算（S1） |  |
| **items** | [**kotlin.collections.List&lt;AfterSaleItemDto&gt;**](AfterSaleItemDto.md) |  |  |
| **fromStatus** | **kotlin.String** | 申请时的订单状态（拒绝/部分退后回退到该状态） |  |
| **appliedAt** | **kotlin.String** |  |  |
| **description** | [**kotlin.Any**](.md) |  |  [optional] |
| **rejectReason** | [**kotlin.Any**](.md) |  |  [optional] |
| **failReason** | [**kotlin.Any**](.md) |  |  [optional] |
| **reviewedAt** | [**kotlin.Any**](.md) |  |  [optional] |
| **refundedAt** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="Type"></a>
## Enum: type
| Name | Value |
| ---- | ----- |
| type | refund_only, return_refund |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | applied, approved, refunding, refunded, rejected |



