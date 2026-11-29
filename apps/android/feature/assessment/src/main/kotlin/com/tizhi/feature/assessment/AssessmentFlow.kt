package com.tizhi.feature.assessment

import com.tizhi.core.network.AssessmentResult
import com.tizhi.core.network.AssessmentSession
import com.tizhi.core.network.QuestionItem

/** 答题阶段：作答 → 确认 → 已提交 */
enum class AssessmentPhase { ANSWERING, CONFIRMING, SUBMITTED }

/**
 * 答题流程状态机（T2.9，需求 §4.1.4）：
 *
 * - 分屏：27 题按 [PAGE_SIZE] 切屏（7/7/7/6，验收要求「4 屏可提交」）；
 * - 进度：已答题数 / 总题数；
 * - 5 级选项：分值只接受 1–5（无「不确定」）；
 * - 返回修改：确认页可按屏回改，答案保留；
 * - 缺项不可提交：本屏未答完不能翻页，全部答完才能进确认页。
 *
 * 刻意不依赖 Android/Compose，纯 Kotlin data class：单测可直接覆盖。
 */
data class AssessmentUiState(
    val sessionId: String,
    val version: String,
    val questions: List<QuestionItem>,
    val answers: Map<Int, Int> = emptyMap(),
    val pageIndex: Int = 0,
    val phase: AssessmentPhase = AssessmentPhase.ANSWERING,
    val submitting: Boolean = false,
    val result: AssessmentResult? = null,
    val error: String? = null,
) {
    val pages: List<List<QuestionItem>>
        get() = if (questions.isEmpty()) emptyList() else questions.chunked(PAGE_SIZE)

    val pageCount: Int get() = pages.size

    val currentPage: List<QuestionItem>
        get() = pages.getOrElse(pageIndex) { emptyList() }

    val questionCount: Int get() = questions.size

    val answeredCount: Int get() = questions.count { (answers[it.seq] ?: 0) in 1..5 }

    val progress: Float
        get() = if (questionCount == 0) 0f else answeredCount.toFloat() / questionCount

    val isPageComplete: Boolean
        get() = currentPage.isNotEmpty() && currentPage.all { (answers[it.seq] ?: 0) in 1..5 }

    val isComplete: Boolean
        get() = questions.isNotEmpty() && questions.all { (answers[it.seq] ?: 0) in 1..5 }

    val isLastPage: Boolean get() = pageCount > 0 && pageIndex >= pageCount - 1

    val unansweredSeqs: List<Int>
        get() = questions.filter { (answers[it.seq] ?: 0) !in 1..5 }.map { it.seq }

    fun pageOf(seq: Int): Int {
        val index = questions.indexOfFirst { it.seq == seq }
        return if (index < 0) 0 else index / PAGE_SIZE
    }

    /** 选中某个选项：非法分值（0、6…）不改变状态 */
    fun select(seq: Int, value: Int): AssessmentUiState {
        if (questions.none { it.seq == seq } || value !in 1..5) {
            return this
        }
        return copy(answers = answers + (seq to value), error = null)
    }

    /** 下一屏：本屏未答完不翻页；最后一屏不越界（改用 [openConfirm]） */
    fun nextPage(): AssessmentUiState {
        if (!isPageComplete || isLastPage || phase != AssessmentPhase.ANSWERING) {
            return this
        }
        return copy(pageIndex = pageIndex + 1)
    }

    fun previousPage(): AssessmentUiState {
        if (pageIndex <= 0) {
            return this
        }
        return copy(pageIndex = pageIndex - 1)
    }

    /** 进入确认页：必须全部答完 */
    fun openConfirm(): AssessmentUiState {
        if (!isComplete) {
            return this
        }
        return copy(phase = AssessmentPhase.CONFIRMING, error = null)
    }

    /** 返回修改：从确认页回到指定屏 */
    fun backToPage(index: Int): AssessmentUiState {
        if (index !in pages.indices) {
            return this
        }
        return copy(pageIndex = index, phase = AssessmentPhase.ANSWERING, error = null)
    }

    fun toSubmitting(): AssessmentUiState {
        if (!isComplete) {
            return this
        }
        return copy(phase = AssessmentPhase.CONFIRMING, submitting = true, error = null)
    }

    fun submitted(result: AssessmentResult): AssessmentUiState =
        copy(phase = AssessmentPhase.SUBMITTED, submitting = false, result = result, error = null)

    fun failed(message: String): AssessmentUiState =
        copy(submitting = false, error = message)

    companion object {
        /** 每屏 7 题：27 题 = 4 屏（7/7/7/6） */
        const val PAGE_SIZE = 7

        fun from(session: AssessmentSession): AssessmentUiState = AssessmentUiState(
            sessionId = session.id,
            version = session.version,
            questions = session.questions,
            answers = session.answers.filterValues { it in 1..5 },
        )
    }
}
