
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
| **tags** | [**kotlin.collections.List&lt;ProductTagRefDto&gt;**](ProductTagRefDto.md) | 客观属性标签（T3.2） |  |
| **skus** | [**kotlin.collections.List&lt;SkuDto&gt;**](SkuDto.md) |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **updatedAt** | **kotlin.String** |  |  |
| **sellingPoint** | [**kotlin.Any**](.md) |  |  [optional] |
| **categoryId** | [**kotlin.Any**](.md) | 归属分类 id（T3.2） |  [optional] |
| **categoryName** | [**kotlin.Any**](.md) | 归属分类名称（展示用） |  [optional] |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | draft, on_sale, off_shelf |



