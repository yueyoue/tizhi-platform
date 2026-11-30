
# PaymentDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **paymentNo** | **kotlin.String** |  |  |
| **orderId** | **kotlin.String** |  |  |
| **orderNo** | **kotlin.String** |  |  |
| **channel** | [**inline**](#Channel) |  |  |
| **tradeType** | [**inline**](#TradeType) |  |  |
| **amountCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 金额（分）：取自订单，客户端不可指定（S1） |  |
| **status** | [**inline**](#Status) |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **providerTradeNo** | [**kotlin.Any**](.md) | 第三方交易号（Mock 为 MOCK-&lt;paymentNo&gt;） |  [optional] |
| **payParams** | [**kotlin.Any**](.md) | 调起支付参数（Mock 为占位参数） |  [optional] |
| **failReason** | [**kotlin.Any**](.md) |  |  [optional] |
| **paidAt** | [**kotlin.Any**](.md) |  |  [optional] |
| **closedAt** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="Channel"></a>
## Enum: channel
| Name | Value |
| ---- | ----- |
| channel | wechat, alipay, mock |


<a id="TradeType"></a>
## Enum: tradeType
| Name | Value |
| ---- | ----- |
| tradeType | APP, JSAPI |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | pending, succeeded, failed, closed |



