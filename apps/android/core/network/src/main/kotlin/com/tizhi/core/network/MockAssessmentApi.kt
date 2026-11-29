package com.tizhi.core.network

import kotlinx.coroutines.delay

/**
 * Mock 数据源（T2.9 答题流程联调用；真实实现在登录与 WebView 接入时替换，UI 不改）。
 *
 * 27 题 = 9 体质 × 3 题，其中 9 道反向题，与 T2.1 占位题库结构一致；
 * 作答只存内存，保存按题序合并，缺项提交抛错（对齐 T2.4「缺项 400」）。
 */
class MockAssessmentApi : AssessmentApi {

    private var session: AssessmentSession = newSession()

    override suspend fun createSession(): AssessmentSession {
        delay(300) // 模拟网络延迟
        if (session.status == AssessmentSession.STATUS_SUBMITTED) {
            session = newSession()
        }
        return session
    }

    override suspend fun saveAnswers(sessionId: String, answers: Map<Int, Int>): AssessmentSession {
        delay(150)
        require(sessionId == session.id) { "会话不存在：$sessionId" }
        require(answers.isNotEmpty()) { "至少提交一道题的作答" }
        val known = session.questions.map { it.seq }.toSet()
        answers.forEach { (seq, value) ->
            require(seq in known) { "题序不在本会话内：$seq" }
            require(AssessmentSession.isValidAnswer(seq, value)) { "分值只能为 1-5：$seq=$value" }
        }
        session = session.copy(answers = session.answers + answers)
        return session
    }

    override suspend fun submit(sessionId: String): AssessmentResult {
        delay(300)
        require(sessionId == session.id) { "会话不存在：$sessionId" }
        require(session.isComplete) { "还有未作答的题目，不能提交" }
        session = session.copy(status = AssessmentSession.STATUS_SUBMITTED)
        return AssessmentResult(
            sessionId = session.id,
            status = session.status,
            conclusion = "占位结论：判定由服务端规则引擎给出，结果页在 T2.10 以 H5 呈现",
        )
    }

    companion object {
        private val DIMENSIONS = listOf(
            "qixu", "yangxu", "yinxu", "tanshi", "shire", "xueyu", "qiyu", "tebing", "pinghe",
        )

        private val QUESTION_TEXTS = listOf(
            "您容易疲乏吗？",
            "您容易气短（呼吸短促）吗？",
            "您容易心慌吗？",
            "您手脚发凉吗？",
            "您胃脘部、背部或腰膝部怕冷吗？",
            "您比一般人耐受不了寒冷吗？",
            "您感到手脚心发热吗？",
            "您感觉身体、脸上发热吗？",
            "您口唇干吗？",
            "您感到身体沉重不轻松吗？",
            "您腹部肥满松软吗？",
            "您额部油脂分泌多吗？",
            "您面部或鼻部有油腻感或者油亮发光吗？",
            "您容易生痤疮或疮疖吗？",
            "您感到口苦或嘴里有异味吗？",
            "您的皮肤在不知不觉中会出现青紫瘀斑吗？",
            "您两颧部有细微红丝吗？",
            "您身体上有哪里疼痛吗？",
            "您容易精神紧张、焦虑不安吗？",
            "您多愁善感、感情脆弱吗？",
            "您容易感到害怕或受到惊吓吗？",
            "您没有感冒时也会打喷嚏吗？",
            "您没有感冒时也会鼻塞、流鼻涕吗？",
            "您容易过敏（对药物、食物、气味、花粉）吗？",
            "您精力充沛吗？",
            "您容易疲乏且休息后不易恢复吗？",
            "您说话声音低弱无力吗？",
        )

        /** 27 道占位题（每隔 3 道一题反向，共 9 道） */
        fun sampleQuestions(): List<QuestionItem> = QUESTION_TEXTS.mapIndexed { index, text ->
            QuestionItem(
                seq = index + 1,
                text = text,
                dimension = DIMENSIONS[index % DIMENSIONS.size],
                reversed = (index + 1) % 3 == 0,
            )
        }

        private fun newSession(): AssessmentSession = AssessmentSession(
            id = "session_mock_0001",
            status = AssessmentSession.STATUS_IN_PROGRESS,
            version = "0.1.0",
            questions = sampleQuestions(),
        )
    }
}
