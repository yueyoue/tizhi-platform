package com.tizhi.feature.assessment

import com.tizhi.core.network.AssessmentResult
import com.tizhi.core.network.AssessmentSession
import com.tizhi.core.network.MockAssessmentApi
import com.tizhi.core.network.QuestionItem
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AssessmentFlowTest {

    private fun initialState(questions: Int = 27): AssessmentUiState = AssessmentUiState.from(
        AssessmentSession(
            id = "s1",
            status = AssessmentSession.STATUS_IN_PROGRESS,
            version = "0.1.0",
            questions = (1..questions).map {
                QuestionItem(seq = it, text = "题 $it", dimension = "qixu")
            },
        ),
    )

    private fun answerCurrentPage(state: AssessmentUiState, value: Int = 3): AssessmentUiState =
        state.currentPage.fold(state) { acc, question -> acc.select(question.seq, value) }

    private fun answerAllPages(state: AssessmentUiState): AssessmentUiState {
        var current = state
        while (true) {
            current = answerCurrentPage(current)
            if (current.isLastPage) {
                return current
            }
            current = current.nextPage()
        }
    }

    @Test
    fun `27 questions split into 4 pages 7-7-7-6`() {
        val state = initialState()
        assertEquals(4, state.pageCount)
        assertEquals(listOf(7, 7, 7, 6), state.pages.map { it.size })
    }

    @Test
    fun `progress counts answered questions`() {
        val state = answerCurrentPage(initialState())
        assertEquals(7, state.answeredCount)
        assertEquals(7.0 / 27.0, state.progress.toDouble(), 0.0001)
        assertTrue(state.isPageComplete)
        assertFalse(state.isComplete)
    }

    @Test
    fun `select ignores seq not in session and values outside the five levels`() {
        val state = initialState().select(1, 0).select(1, 6).select(99, 3)
        assertTrue(state.answers.isEmpty())

        val valid = initialState().select(1, 5)
        assertEquals(5, valid.answers[1])
    }

    @Test
    fun `next page requires the current page to be complete`() {
        val incomplete = initialState().select(1, 3).nextPage()
        assertEquals(0, incomplete.pageIndex)

        val advanced = answerCurrentPage(initialState()).nextPage()
        assertEquals(1, advanced.pageIndex)
    }

    @Test
    fun `last page cannot advance and confirm requires every answer`() {
        val singlePage = answerCurrentPage(initialState(questions = 7))
        assertTrue(singlePage.isLastPage)
        assertEquals(0, singlePage.nextPage().pageIndex)
        assertEquals(AssessmentPhase.CONFIRMING, singlePage.openConfirm().phase)

        val incomplete = initialState(questions = 7).select(1, 2)
        assertEquals(AssessmentPhase.ANSWERING, incomplete.openConfirm().phase)
    }

    @Test
    fun `back to page keeps answers and returns to answering`() {
        val answered = answerAllPages(initialState())
        assertEquals(27, answered.answeredCount)

        val confirming = answered.openConfirm()
        assertEquals(AssessmentPhase.CONFIRMING, confirming.phase)

        val back = confirming.backToPage(1)
        assertEquals(AssessmentPhase.ANSWERING, back.phase)
        assertEquals(1, back.pageIndex)
        assertEquals(27, back.answeredCount)
        assertTrue(back.isComplete)

        // 非法页码不改变状态
        assertEquals(1, back.backToPage(9).pageIndex)
    }

    @Test
    fun `unanswered seqs list missing questions`() {
        val state = initialState().select(1, 2).select(27, 5)
        assertEquals(25, state.unansweredSeqs.size)
        assertFalse(state.unansweredSeqs.contains(1))
        assertFalse(state.unansweredSeqs.contains(27))
        assertTrue(state.unansweredSeqs.contains(2))
    }

    @Test
    fun `submit lifecycle`() {
        val complete = answerCurrentPage(initialState(questions = 7))
        val submitting = complete.toSubmitting()
        assertTrue(submitting.submitting)

        val failed = submitting.failed("网络异常")
        assertFalse(failed.submitting)
        assertEquals("网络异常", failed.error)

        val result = AssessmentResult("s1", AssessmentSession.STATUS_SUBMITTED, "占位结论")
        val done = submitting.submitted(result)
        assertEquals(AssessmentPhase.SUBMITTED, done.phase)
        assertEquals(result, done.result)
        assertFalse(done.submitting)
    }

    @Test
    fun `from session drops invalid persisted answers`() {
        val state = AssessmentUiState.from(
            AssessmentSession(
                id = "s2",
                status = AssessmentSession.STATUS_IN_PROGRESS,
                version = "0.1.0",
                questions = listOf(
                    QuestionItem(seq = 1, text = "题 1", dimension = "qixu"),
                    QuestionItem(seq = 2, text = "题 2", dimension = "qixu"),
                ),
                answers = mapOf(1 to 3, 2 to 9),
            ),
        )
        assertEquals(mapOf(1 to 3), state.answers)
    }

    @Test
    fun `mock api drives the flow end to end`() = runTest {
        val api = MockAssessmentApi()
        val state = answerAllPages(AssessmentUiState.from(api.createSession()))
        assertEquals(4, state.pageCount)
        assertTrue(state.isComplete)

        val saved = api.saveAnswers(state.sessionId, state.answers)
        val result = api.submit(saved.id)
        assertEquals(AssessmentSession.STATUS_SUBMITTED, result.status)

        val submitted = state.toSubmitting().submitted(result)
        assertEquals(AssessmentPhase.SUBMITTED, submitted.phase)
        assertEquals(result.conclusion, submitted.result?.conclusion)
    }
}
