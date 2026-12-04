
# InvoiceDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **invoiceNo** | **kotlin.String** |  |  |
| **orderId** | **kotlin.String** |  |  |
| **titleType** | [**inline**](#TitleType) |  |  |
| **title** | **kotlin.String** |  |  |
| **email** | **kotlin.String** |  |  |
| **amountCents** | [**java.math.BigDecimal**](java.math.BigDecimal.md) | 开票金额（分），服务端计算（S1） |  |
| **status** | [**inline**](#Status) |  |  |
| **provider** | **kotlin.String** |  |  |
| **appliedAt** | **kotlin.String** |  |  |
| **taxNo** | [**kotlin.Any**](.md) |  |  [optional] |
| **phone** | [**kotlin.Any**](.md) |  |  [optional] |
| **providerInvoiceNo** | [**kotlin.Any**](.md) |  |  [optional] |
| **downloadUrl** | [**kotlin.Any**](.md) |  |  [optional] |
| **failReason** | [**kotlin.Any**](.md) |  |  [optional] |
| **issuedAt** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="TitleType"></a>
## Enum: titleType
| Name | Value |
| ---- | ----- |
| titleType | personal, company |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | applied, issuing, issued, failed, cancelled |



