package com.tizhi.core.network

/** 食材（白名单通用名，不含品牌）：与 T2.5 `GET /v1/advice/foods` 同构 */
data class FoodItem(
    val code: String,
    val name: String,
)

/** 建议条目：四分区之一条，正文不含品牌/链接/剂量（§4.1.10 允许禁止表） */
data class AdviceEntry(
    val entryCode: String,
    val title: String,
    val body: String,
    val foods: List<FoodItem> = emptyList(),
)

/** 建议分区：固定四分区与展示顺序（饮食/起居/运动/情志） */
data class AdvicePartition(
    val partition: String,
    val label: String,
    val entries: List<AdviceEntry>,
)

/** 建议库快照（与 `GET /v1/advice/current` 同构；dimension 只影响条目集合，不影响分区顺序） */
data class AdviceLibrary(
    val version: String,
    val partitions: List<AdvicePartition>,
) {
    companion object {
        /** 四分区固定顺序（需求 §4.1.10），任何展示都按此序，不依赖返回顺序 */
        val PARTITION_ORDER = listOf("diet", "routine", "exercise", "emotion")
    }
}

/**
 * 建议 API 抽象（T2.5 接口的客户端侧）。
 *
 * T2.11 用 [MockAdviceApi] 打通页面；真实 HTTP + 登录态与结果页一起留待登录接入后替换，UI 不改。
 */
interface AdviceApi {
    /** 当前建议库；dimension 为体质维度码（null = 通用视图） */
    suspend fun current(dimension: String? = null): AdviceLibrary

    /** 食材白名单目录（食材清单页） */
    suspend fun foods(): List<FoodItem>
}
