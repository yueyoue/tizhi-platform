package com.tizhi.core.network

import kotlinx.coroutines.delay

/** Mock 数据源（T0.6 骨架用；真实 API 在 T2.4 接入，切换实现不改 UI） */
class MockAssessmentApi : AssessmentApi {

    override suspend fun createSession(): AssessmentSession {
        delay(300) // 模拟网络延迟
        return AssessmentSession(
            id = "session_mock_0001",
            questions = sampleQuestions,
        )
    }

    companion object {
        val sampleQuestions: List<QuestionItem> = listOf(
            QuestionItem("q01", "您容易疲乏吗？", "QIXU"),
            QuestionItem("q02", "您容易气短（呼吸短促）吗？", "QIXU"),
            QuestionItem("q03", "您手脚发凉吗？", "YANGXU"),
            QuestionItem("q04", "您感到身体沉重吗？", "TANSHI"),
            QuestionItem("q05", "您容易紧张或情绪低落吗？", "QIXU_YU"),
            QuestionItem("q06", "您睡眠安稳吗？", "PINGHE", reversed = true),
        )
    }
}
