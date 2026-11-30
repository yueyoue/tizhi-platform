
# OrderDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **orderNo** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **totalAmountCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 商品金额合计（分），服务端计算（S1） |  |
| **refundedAmountCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 累计已退款金额（分） |  |
| **receiverName** | **kotlin.String** | 收货人姓名快照 |  |
| **receiverPhone** | **kotlin.String** | 收货手机号快照 |  |
| **receiverAddress** | **kotlin.String** | 收货地址快照 |  |
| **items** | [**kotlin.collections.List&lt;OrderItemDto&gt;**](OrderItemDto.md) |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **remark** | [**kotlin.Any**](.md) |  |  [optional] |
| **paidAt** | [**kotlin.Any**](.md) |  |  [optional] |
| **shippedAt** | [**kotlin.Any**](.md) |  |  [optional] |
| **completedAt** | [**kotlin.Any**](.md) |  |  [optional] |
| **cancelledAt** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | pending_payment, paid, shipped, completed, cancelled, refunding, refunded |



