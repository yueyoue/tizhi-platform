package com.tizhi.core.network

import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MockAssessmentApiTest {

    @Test
    fun `createSession returns sample questions`() = runTest {
        val session = MockAssessmentApi().createSession()
        assertTrue(session.id.isNotBlank())
        assertEquals(6, session.questions.size)
        assertTrue(session.questions.all { it.text.isNotBlank() })
    }
}
