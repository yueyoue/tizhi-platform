
# ShipmentDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **shipmentNo** | **kotlin.String** |  |  |
| **orderId** | **kotlin.String** |  |  |
| **carrier** | **kotlin.String** | 承运商编码（如 SF） |  |
| **trackingNo** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **shippedAt** | **kotlin.String** |  |  |
| **carrierName** | [**kotlin.Any**](.md) |  |  [optional] |
| **deliveredAt** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | shipped, in_transit, delivered, returned |



