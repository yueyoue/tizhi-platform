package com.tizhi.core.network

import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MockAssessmentApiTest {

    @Test
    fun `createSession returns 27 questions across 9 dimensions with 9 reversed`() = runTest {
        val session = MockAssessmentApi().createSession()
        assertEquals("session_mock_0001", session.id)
        assertEquals(AssessmentSession.STATUS_IN_PROGRESS, session.status)
        assertEquals("0.1.0", session.version)
        assertEquals(27, session.questionCount)
        assertEquals(27, session.questions.map { it.seq }.distinct().size)
        assertEquals(9, session.questions.map { it.dimension }.distinct().size)
        assertEquals(9, session.questions.count { it.reversed })
        assertTrue(session.questions.all { it.text.isNotBlank() })
        assertEquals(0, session.answeredCount)
    }

    @Test
    fun `scale options are five levels without uncertain`() {
        assertEquals(listOf(1, 2, 3, 4, 5), SCALE_OPTIONS.map { it.value })
        assertEquals(listOf("没有", "很少", "有时", "经常", "总是"), SCALE_OPTIONS.map { it.label })
        assertTrue(SCALE_OPTIONS.none { it.label.contains("不确定") })
    }

    @Test
    fun `saveAnswers merges by seq and rejects values outside 1-5`() = runTest {
        val api = MockAssessmentApi()
        val session = api.createSession()

        val saved = api.saveAnswers(session.id, mapOf(1 to 3, 2 to 5))
        assertEquals(mapOf(1 to 3, 2 to 5), saved.answers)
        assertEquals(2, saved.answeredCount)

        val merged = api.saveAnswers(session.id, mapOf(1 to 4))
        assertEquals(4, merged.answers[1])
        assertEquals(5, merged.answers[2])

        try {
            api.saveAnswers(session.id, mapOf(3 to 6))
            throw AssertionError("非法分值应当被拒绝")
        } catch (expected: IllegalArgumentException) {
            assertTrue(expected.message.orEmpty().contains("1-5"))
        }
    }

    @Test
    fun `submit rejects missing answers then succeeds when complete`() = runTest {
        val api = MockAssessmentApi()
        val session = api.createSession()

        try {
            api.submit(session.id)
            throw AssertionError("缺项提交应当被拒绝")
        } catch (expected: IllegalArgumentException) {
            assertTrue(expected.message.orEmpty().contains("未作答"))
        }

        api.saveAnswers(session.id, session.questions.associate { it.seq to 3 })
        val result = api.submit(session.id)
        assertEquals(AssessmentSession.STATUS_SUBMITTED, result.status)
        assertTrue(result.conclusion.isNotBlank())

        // 提交后再取会话：拿到新的 in_progress 会话，可重复评测
        val reopened = api.createSession()
        assertEquals(AssessmentSession.STATUS_IN_PROGRESS, reopened.status)
        assertEquals(0, reopened.answeredCount)
    }
}
