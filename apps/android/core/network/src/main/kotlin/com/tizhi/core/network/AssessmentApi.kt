package com.tizhi.core.network

/** 5 级选项（GB/T 46939—2025 选项口径）：**没有「不确定」**，避免无效作答 */
data class ScaleOption(
    val value: Int,
    val label: String,
)

/** 量表固定 5 级选项（值 1–5；不含「不确定」） */
val SCALE_OPTIONS: List<ScaleOption> = listOf(
    ScaleOption(1, "没有"),
    ScaleOption(2, "很少"),
    ScaleOption(3, "有时"),
    ScaleOption(4, "经常"),
    ScaleOption(5, "总是"),
)

/** 评测题目（题序与量表配置对齐；reversed 为反向计分题，UI 不改选项顺序） */
data class QuestionItem(
    val seq: Int,
    val text: String,
    val dimension: String,
    val reversed: Boolean = false,
)

/** 评测会话（与 T2.4 会话接口同构；answers 为题序 → 分值） */
data class AssessmentSession(
    val id: String,
    val status: String,
    val version: String,
    val questions: List<QuestionItem>,
    val answers: Map<Int, Int> = emptyMap(),
) {
    val questionCount: Int get() = questions.size

    val answeredCount: Int get() = answers.count { (seq, value) -> isValidAnswer(seq, value) }

    val isComplete: Boolean
        get() = questions.isNotEmpty() && questions.all { (answers[it.seq] ?: 0) in 1..5 }

    companion object {
        const val STATUS_IN_PROGRESS = "in_progress"
        const val STATUS_SUBMITTED = "submitted"

        /** 只接受 1–5：题序必须为正，分值必须是 5 级选项之一 */
        fun isValidAnswer(seq: Int, value: Int): Boolean = seq > 0 && value in 1..5
    }
}

/** 提交结果（结构化判定与结论由服务端 T2.2/T2.4 给出；结果页 H5 在 T2.10） */
data class AssessmentResult(
    val sessionId: String,
    val status: String,
    val conclusion: String,
)

/**
 * 评测 API 抽象。
 *
 * T2.9 只做答题流程，默认实现仍是 [MockAssessmentApi]（切换真实实现不改 UI）；
 * 真实 HTTP + 登录态接入与 T2.10 WebView 一起做，接口形状已按 T2.4 定型。
 */
interface AssessmentApi {
    suspend fun createSession(): AssessmentSession

    /** 分屏保存：一次提交一屏的作答，服务端按题序合并 */
    suspend fun saveAnswers(sessionId: String, answers: Map<Int, Int>): AssessmentSession

    suspend fun submit(sessionId: String): AssessmentResult
}
