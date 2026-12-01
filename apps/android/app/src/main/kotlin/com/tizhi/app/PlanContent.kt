package com.tizhi.app

/** 今日计划演示数据（对接服务端后替换为时辰任务接口） */
data class PlanItem(
    val shichen: String,
    val time: String,
    val title: String,
    val done: Boolean,
)

object TodayPlan {
    const val done: Int = 11
    const val total: Int = 24

    val items: List<PlanItem> = listOf(
        PlanItem("辰时", "07:00-09:00", "吃早餐养胃，七分饱", true),
        PlanItem("巳时", "09:00-11:00", "适度活动，别久坐", true),
        PlanItem("午时", "11:00-13:00", "午休 20 分钟养心", false),
        PlanItem("申时", "15:00-17:00", "喝温水，起身走动", false),
        PlanItem("戌时", "19:00-21:00", "泡脚放松，少看屏幕", false),
    )
}
