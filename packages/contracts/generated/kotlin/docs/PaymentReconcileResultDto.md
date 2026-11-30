
# PaymentReconcileResultDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **date** | **kotlin.String** |  |  |
| **channel** | **kotlin.String** |  |  |
| **skipped** | **kotlin.Boolean** | Mock 通道无对账单时明确跳过（不误报差异） |  |
| **localTotal** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **localSucceeded** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **localPending** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **checked** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **matched** | [**java.math.BigDecimal**](java.math.BigDecimal.md) |  |  |
| **mismatches** | [**kotlin.collections.List&lt;PaymentReconcileMismatchDto&gt;**](PaymentReconcileMismatchDto.md) |  |  |
| **errors** | [**kotlin.collections.List&lt;PaymentReconcileErrorDto&gt;**](PaymentReconcileErrorDto.md) |  |  |
| **reason** | [**kotlin.Any**](.md) |  |  [optional] |



