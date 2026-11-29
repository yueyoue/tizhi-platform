package com.tizhi.feature.assessment

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.AssessmentApi
import com.tizhi.core.network.MockAssessmentApi
import com.tizhi.core.network.QuestionItem
import com.tizhi.core.network.SCALE_OPTIONS
import kotlinx.coroutines.launch

/**
 * 体质评测答题页（T2.9）：27 题分 4 屏、进度、5 级选项（无「不确定」）、返回修改、
 * 缺项不可提交。判定与结果页不在这里——结果页在 T2.10 用 H5 + WebView 呈现。
 */
@Composable
fun AssessmentScreen(api: AssessmentApi? = null, onSubmitted: (String) -> Unit = {}) {
    // 默认实现只建一次：若把 MockAssessmentApi() 写在默认参数里，每次重组都会换实例并重开会话
    val assessmentApi = remember(api) { api ?: MockAssessmentApi() }
    var state by remember { mutableStateOf<AssessmentUiState?>(null) }
    var loadError by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(assessmentApi) {
        loadError = null
        runCatching { assessmentApi.createSession() }
            .onSuccess { session -> state = AssessmentUiState.from(session) }
            .onFailure { error -> loadError = error.message ?: "评测加载失败" }
    }

    val snapshot = state
    when {
        snapshot == null -> StatusPage(loadError ?: "评测加载中…")

        snapshot.phase == AssessmentPhase.SUBMITTED -> SubmittedPage(snapshot)

        snapshot.phase == AssessmentPhase.CONFIRMING -> ConfirmPage(
            state = snapshot,
            onBackToPage = { index -> state = snapshot.backToPage(index) },
            onSubmit = {
                val submitting = snapshot.toSubmitting()
                state = submitting
                scope.launch {
                    runCatching {
                        assessmentApi.saveAnswers(submitting.sessionId, submitting.answers)
                        assessmentApi.submit(submitting.sessionId)
                    }.onSuccess { result ->
                        state = submitting.submitted(result)
                        // T2.10：提交后进结果页（H5 + WebView）
                        onSubmitted(result.sessionId)
                    }.onFailure { error -> state = submitting.failed(error.message ?: "提交失败") }
                }
            },
        )

        else -> AnswerPage(
            state = snapshot,
            onSelect = { seq, value -> state = snapshot.select(seq, value) },
            onPrevious = { state = snapshot.previousPage() },
            onNext = {
                val next = snapshot.nextPage()
                state = next
                val pageAnswers = snapshot.answers
                    .filterKeys { seq -> snapshot.currentPage.any { it.seq == seq } }
                if (pageAnswers.isNotEmpty()) {
                    // 分屏保存（T2.4）：翻页即落库；失败只提示，不阻塞本地作答
                    scope.launch {
                        runCatching { assessmentApi.saveAnswers(snapshot.sessionId, pageAnswers) }
                            .onFailure { error -> state = state?.failed(error.message ?: "保存失败") }
                    }
                }
            },
            onConfirm = { state = snapshot.openConfirm() },
        )
    }
}

@Composable
private fun StatusPage(text: String) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = text, style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun AnswerPage(
    state: AssessmentUiState,
    onSelect: (Int, Int) -> Unit,
    onPrevious: () -> Unit,
    onNext: () -> Unit,
    onConfirm: () -> Unit,
) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "体质评测", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "依据 GB/T 46939—2025《中医体质分类与判定》（占位题库）",
            style = MaterialTheme.typography.bodySmall,
        )
        Spacer(modifier = Modifier.height(12.dp))

        Text(
            text = "第 ${state.pageIndex + 1}/${state.pageCount} 屏 · 已答 " +
                "${state.answeredCount}/${state.questionCount}",
            style = MaterialTheme.typography.bodyMedium,
        )
        LinearProgressIndicator(
            progress = { state.progress },
            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
        )

        LazyColumn(modifier = Modifier.weight(1f)) {
            items(state.currentPage, key = { it.seq }) { question ->
                QuestionRow(
                    question = question,
                    selected = state.answers[question.seq],
                    onSelect = onSelect,
                )
            }
        }

        state.error?.let { message ->
            Text(
                text = message,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall,
            )
        }
        Spacer(modifier = Modifier.height(8.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            OutlinedButton(onClick = onPrevious, enabled = state.pageIndex > 0) {
                Text(text = "上一屏")
            }
            Spacer(modifier = Modifier.weight(1f))
            if (state.isLastPage) {
                Button(onClick = onConfirm, enabled = state.isComplete) {
                    Text(text = "确认提交")
                }
            } else {
                Button(onClick = onNext, enabled = state.isPageComplete) {
                    Text(text = "下一屏")
                }
            }
        }
    }
}

@Composable
private fun QuestionRow(
    question: QuestionItem,
    selected: Int?,
    onSelect: (Int, Int) -> Unit,
) {
    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Text(
            text = "${question.seq}. ${question.text}",
            style = MaterialTheme.typography.bodyLarge,
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            SCALE_OPTIONS.forEach { option ->
                FilterChip(
                    selected = selected == option.value,
                    onClick = { onSelect(question.seq, option.value) },
                    label = {
                        Text(text = option.label, style = MaterialTheme.typography.labelSmall)
                    },
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}

@Composable
private fun ConfirmPage(
    state: AssessmentUiState,
    onBackToPage: (Int) -> Unit,
    onSubmit: () -> Unit,
) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "确认提交", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "已答 ${state.answeredCount}/${state.questionCount} 题，可按屏返回修改",
            style = MaterialTheme.typography.bodyMedium,
        )
        Spacer(modifier = Modifier.height(12.dp))

        Column(modifier = Modifier.weight(1f)) {
            state.pages.forEachIndexed { index, page ->
                val answered = page.count { (state.answers[it.seq] ?: 0) in 1..5 }
                Row(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "第 ${index + 1} 屏 · 已答 $answered/${page.size}",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                    Spacer(modifier = Modifier.weight(1f))
                    TextButton(onClick = { onBackToPage(index) }) {
                        Text(text = "返回修改")
                    }
                }
            }
        }

        state.error?.let { message ->
            Text(
                text = message,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall,
            )
        }
        Spacer(modifier = Modifier.height(8.dp))

        Button(
            onClick = onSubmit,
            enabled = state.isComplete && !state.submitting,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(text = if (state.submitting) "提交中…" else "提交评测")
        }
    }
}

@Composable
private fun SubmittedPage(state: AssessmentUiState) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(text = "已提交", style = MaterialTheme.typography.headlineSmall)
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = state.result?.conclusion ?: "评测已提交",
            style = MaterialTheme.typography.bodyMedium,
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = "结果页（H5 + 标签渲染）在 T2.10 接入，本屏为占位",
            style = MaterialTheme.typography.bodySmall,
        )
    }
}
