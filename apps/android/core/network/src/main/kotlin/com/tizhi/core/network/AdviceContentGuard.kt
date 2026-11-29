package com.tizhi.core.network

/**
 * 建议页内容守卫（T2.11 验收「断言页内无品牌/链接」）。
 *
 * 纯函数：扫描分区名、条目标题/正文与食材名，命中即返回违规文本。
 * 页面在渲染前调用它，命中就拒绝展示（不静默降级）；单测同时用它守住 Mock 文案。
 *
 * 规则对应需求 §4.1.10 的「禁止」列：
 * - 链接与站外导流；第三方平台/联系方式；
 * - 价格与交易词（建议页不挂商品，商品只能从中性入口进食材清单）；
 * - 品牌/店铺词；
 * - 剂量（「每日 15g 茯苓」），频次（每周数次、23 点）不算。
 */
object AdviceContentGuard {
    private val FORBIDDEN: List<Regex> = listOf(
        Regex("https?://|www\\.", RegexOption.IGNORE_CASE),
        Regex("加\\s*[vV]|微信|淘宝|京东|天猫|拼多多|小程序"),
        Regex("[¥￥]|价格|购买|下单|购物车|包邮|优惠券"),
        Regex("品牌|旗舰店|专卖店|官方店"),
        Regex(
            "(每日|每天|每次|一日|服用|煎服)[^。；;\\n]{0,8}\\d+(\\.\\d+)?\\s*(g|mg|克|毫升|ml|片|粒|钱|两)",
            RegexOption.IGNORE_CASE,
        ),
    )

    /** 返回命中的文本（空列表 = 全部通过） */
    fun violations(texts: List<String>): List<String> =
        texts.filter { text -> FORBIDDEN.any { it.containsMatchIn(text) } }

    fun violations(library: AdviceLibrary): List<String> = violations(textsOf(library))

    /** 建议库中所有面向用户的文本（分区名 + 标题 + 正文 + 食材名） */
    fun textsOf(library: AdviceLibrary): List<String> {
        val texts = mutableListOf<String>()
        for (partition in library.partitions) {
            texts.add(partition.label)
            for (entry in partition.entries) {
                texts.add(entry.title)
                texts.add(entry.body)
                for (food in entry.foods) {
                    texts.add(food.name)
                }
            }
        }
        return texts
    }
}
