
# ProductDto

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.String** |  |  |
| **code** | **kotlin.String** |  |  |
| **title** | **kotlin.String** |  |  |
| **detail** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **images** | [**kotlin.collections.List&lt;ProductImageDto&gt;**](ProductImageDto.md) |  |  |
| **attributes** | **kotlin.collections.Map&lt;kotlin.String, kotlin.String&gt;** |  |  |
| **skus** | [**kotlin.collections.List&lt;SkuDto&gt;**](SkuDto.md) |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **updatedAt** | **kotlin.String** |  |  |
| **sellingPoint** | [**kotlin.Any**](.md) |  |  [optional] |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | draft, on_sale, off_shelf |



