
# SettlementDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **statementNo** | **kotlin.String** |  |  |
| **supplierId** | **kotlin.String** |  |  |
| **periodStart** | **kotlin.String** |  |  |
| **periodEnd** | **kotlin.String** |  |  |
| **amountCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 结算金额（分），服务端按完成供货单汇总 |  |
| **deductionCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **status** | [**inline**](#Status) |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **invoiceNo** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | confirmed, paid |



