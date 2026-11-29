package com.tizhi.core.network

import kotlinx.coroutines.delay

/**
 * 建议库 Mock（T2.11）：四分区固定顺序 + 12 个白名单食材。
 *
 * 文案严格按需求 §4.1.10 的「允许」列写：只有食材通用名、做法、频次与作息/运动/放松建议；
 * 不出现品牌、链接、价格、商品卡、剂量与疗效表述——这一点由 `AdviceContentGuard` 单测守住。
 */
class MockAdviceApi : AdviceApi {

    override suspend fun current(dimension: String?): AdviceLibrary {
        delay(200) // 模拟网络延迟
        return library()
    }

    override suspend fun foods(): List<FoodItem> {
        delay(120)
        return FOODS
    }

    companion object {
        const val VERSION = "0.1.0"

        val FOODS: List<FoodItem> = listOf(
            FoodItem("yam", "山药"),
            FoodItem("lotus_seed", "莲子"),
            FoodItem("adzuki_bean", "赤小豆"),
            FoodItem("coix_seed", "薏苡仁"),
            FoodItem("poria", "茯苓"),
            FoodItem("jujube", "红枣"),
            FoodItem("longan", "桂圆"),
            FoodItem("millet", "小米"),
            FoodItem("lily_bulb", "百合"),
            FoodItem("tremella", "银耳"),
            FoodItem("black_sesame", "黑芝麻"),
            FoodItem("walnut", "核桃"),
        )

        private fun food(code: String): FoodItem =
            FOODS.first { it.code == code }

        fun library(): AdviceLibrary = AdviceLibrary(
            version = VERSION,
            partitions = listOf(
                AdvicePartition(
                    partition = "diet",
                    label = "饮食建议",
                    entries = listOf(
                        AdviceEntry(
                            entryCode = "diet_common_01",
                            title = "赤小豆薏苡仁粥",
                            body = "可适量选择赤小豆、薏苡仁、山药等常见食材，煮粥或煲汤均可。",
                            foods = listOf(
                                food("adzuki_bean"),
                                food("coix_seed"),
                                food("yam"),
                            ),
                        ),
                        AdviceEntry(
                            entryCode = "diet_common_02",
                            title = "三餐定时",
                            body = "主食粗细搭配，每餐七八分饱即可。",
                            foods = listOf(food("millet")),
                        ),
                    ),
                ),
                AdvicePartition(
                    partition = "routine",
                    label = "起居建议",
                    entries = listOf(
                        AdviceEntry(
                            entryCode = "routine_common_01",
                            title = "23 点前入睡",
                            body = "建议 23 点前入睡，保持规律作息。",
                        ),
                        AdviceEntry(
                            entryCode = "routine_common_02",
                            title = "注意腰腹保暖",
                            body = "居室常通风，季节交替时注意腰腹与足部保暖。",
                        ),
                    ),
                ),
                AdvicePartition(
                    partition = "exercise",
                    label = "运动建议",
                    entries = listOf(
                        AdviceEntry(
                            entryCode = "exercise_common_01",
                            title = "八段锦",
                            body = "八段锦动作舒缓，适合日常练习，量力而行。",
                        ),
                        AdviceEntry(
                            entryCode = "exercise_common_02",
                            title = "快走 30 分钟",
                            body = "快走以微微出汗为宜，每周可安排数次。",
                        ),
                    ),
                ),
                AdvicePartition(
                    partition = "emotion",
                    label = "情志建议",
                    entries = listOf(
                        AdviceEntry(
                            entryCode = "emotion_common_01",
                            title = "深呼吸练习",
                            body = "可尝试深呼吸练习，帮助放松。",
                        ),
                        AdviceEntry(
                            entryCode = "emotion_common_02",
                            title = "留出安静时间",
                            body = "给自己留出安静时间，做喜欢的事。",
                        ),
                    ),
                ),
            ),
        )
    }
}
