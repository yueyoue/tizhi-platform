package com.tizhi.core.network

/** 评测题目（占位结构，正式量表在 T2.1 按 GB/T 46939—2025 落地） */
data class QuestionItem(
    val id: String,
    val text: String,
    val dimension: String,
    val reversed: Boolean = false,
)

/** 评测会话 */
data class AssessmentSession(
    val id: String,
    val questions: List<QuestionItem>,
)

/** 评测 API 抽象（真实实现在 T2.4 接入，见 packages/contracts） */
interface AssessmentApi {
    suspend fun createSession(): AssessmentSession
}
