package com.tizhi.core.common

/**
 * 开屏广告合规策略（《互联网弹窗信息推送服务管理规定》第五、八条 / 需求 §4.7-1 / A11）。
 *
 * 一期未接入任何第三方广告 SDK，开屏是本地品牌位：不联网、不采集、不跳转。
 * 三条硬线集中在 [isCompliant] 校验，避免 UI 层把关闭按钮藏起来或加摇一摇误触跳转。
 */
object SplashAdPolicy {
    /** 显著广告标识：必须常驻可见，不得折叠、不得与主体同色淹没 */
    const val AD_LABEL: String = "广告"

    /** 关闭按钮文案：明确、一键，不使用「跳过领奖」等误导话术 */
    const val CLOSE_LABEL: String = "关闭"

    /** 自动关闭兜底秒数：用户随时可提前手动关闭，不等待倒计时 */
    const val AUTO_CLOSE_SECONDS: Int = 3

    /** 摇一摇跳转：硬线关闭，开屏页不得注册加速度传感器 */
    const val SHAKE_TO_JUMP_ENABLED: Boolean = false

    /** 主体点击跳转：一期无落地页，硬线关闭，避免误触跳转 */
    const val CLICK_THROUGH_ENABLED: Boolean = false

    /**
     * 合规校验：四项硬线同时满足才允许展示开屏。
     *
     * 四个开关全部由调用方显式传入，防止默认值掩盖真实 UI 状态；任一项违规即返回 false。
     *
     * @param adLabelShown 是否显著标明「广告」
     * @param closeButtonShown 是否有常驻可见的一键关闭入口
     * @param shakeJumpEnabled 是否启用摇一摇跳转（必须为 false）
     * @param clickThroughEnabled 是否启用广告主体点击跳转（必须为 false）
     */
    fun isCompliant(
        adLabelShown: Boolean,
        closeButtonShown: Boolean,
        shakeJumpEnabled: Boolean,
        clickThroughEnabled: Boolean,
    ): Boolean = adLabelShown && closeButtonShown && !shakeJumpEnabled && !clickThroughEnabled
}
