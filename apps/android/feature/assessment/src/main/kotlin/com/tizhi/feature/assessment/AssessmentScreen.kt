package com.tizhi.feature.assessment

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tizhi.core.network.AssessmentSession
import com.tizhi.core.network.MockAssessmentApi

/**
 * 评测骨架页（T0.6）：展示 Mock 题目列表。
 * 分屏答题流程在 T2.9 落地；结果页 H5 在 T2.10。
 */
@Composable
fun AssessmentScreen(api: MockAssessmentApi = MockAssessmentApi()) {
    val session by produceState<AssessmentSession?>(initialValue = null) {
        value = api.createSession()
    }

    Column(modifier = Modifier.padding(16.dp)) {
        Text(text = "体质评测", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "依据 GB/T 46939—2025《中医体质分类与判定》（占位题库）",
            style = MaterialTheme.typography.bodySmall,
        )
        Spacer(modifier = Modifier.height(12.dp))

        val current = session
        if (current == null) {
            Text(text = "加载中…", style = MaterialTheme.typography.bodyMedium)
        } else {
            LazyColumn {
                items(current.questions) { q ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 8.dp),
                    ) {
                        Text(text = q.id, style = MaterialTheme.typography.labelMedium)
                        Spacer(modifier = Modifier.padding(horizontal = 4.dp))
                        Text(text = q.text, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
    }
}
