@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.tizhi.app

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp

private enum class AdvisorPhase { INTRO, QUIZ, RESULT }

private data class QuizQuestion(val text: String, val options: List<String>)

private val DEMO_QUESTIONS = listOf(
    QuizQuestion("您容易疲乏吗？", listOf("完全没有", "很少", "有时", "经常", "总是")),
    QuizQuestion("您手脚发凉吗？", listOf("完全没有", "很少", "有时", "经常", "总是")),
    QuizQuestion("您容易口干咽燥吗？", listOf("完全没有", "很少", "有时", "经常", "总是")),
    QuizQuestion("您面部容易油腻或长痘吗？", listOf("完全没有", "很少", "有时", "经常", "总是")),
)

private val DEMO_DIMS = listOf(
    "平和" to 72, "气虚" to 58, "阳虚" to 41, "阴虚" to 46, "痰湿" to 38,
    "湿热" to 35, "血瘀" to 28, "气郁" to 33, "特禀" to 22,
)

/**
 * 养生顾问（UI v2）：顾问问候 → 演示答题 → 小人结果页。
 *
 * 本轮只换 UI：题目与九维分值仍为演示数据（后端 `AssessmentResultDto.result` 已有结构化分值，
 * 接真实评测后替换这一层即可）；「完整报告」入口在真实会话接入前保持禁用，不做假跳转。
 */
@Composable
fun AdvisorScreen(onFinished: () -> Unit, onBackHome: () -> Unit) {
    var phase by remember { mutableStateOf(AdvisorPhase.INTRO) }
    var index by remember { mutableStateOf(0) }
    var adviceOpen by remember { mutableStateOf(false) }

    LaunchedEffect(phase) {
        if (phase == AdvisorPhase.RESULT) onFinished()
    }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        when (phase) {
            AdvisorPhase.INTRO -> AdvisorIntro(
                onStart = {
                    index = 0
                    phase = AdvisorPhase.QUIZ
                },
            )

            AdvisorPhase.QUIZ -> AdvisorQuiz(
                index = index,
                onPrev = { if (index > 0) index -= 1 },
                onPick = {
                    if (index + 1 >= DEMO_QUESTIONS.size) phase = AdvisorPhase.RESULT else index += 1
                },
                onSkip = {
                    if (index + 1 >= DEMO_QUESTIONS.size) phase = AdvisorPhase.RESULT else index += 1
                },
            )

            AdvisorPhase.RESULT -> AdvisorResult(
                adviceOpen = adviceOpen,
                onOpenAdvice = { adviceOpen = true },
                onBackHome = onBackHome,
            )
        }
    }
}

@Composable
private fun AdvisorIntro(onStart: () -> Unit) {
    Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Image(
                painter = painterResource(id = R.drawable.advisor_avatar),
                contentDescription = "养生顾问形象",
                contentScale = ContentScale.Crop,
                modifier = Modifier.size(64.dp).clip(CircleShape),
            )
            Spacer(modifier = Modifier.width(12.dp))
            Column {
                Text(
                    text = "你好，我是你的养生顾问",
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                )
                Text(
                    text = "请先进行体质评测，我会按结果给出饮食、作息和活动建议。",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 4.dp),
                )
            }
        }
        Text(
            text = "根据最近三个月的真实感受作答，没有对错之分。量表共 27 题，本版本演示前 4 题。",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 14.dp),
        )
        Row(modifier = Modifier.fillMaxWidth().padding(vertical = 14.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("1 · 作答", "2 · 生成结果", "3 · 查看建议").forEach { step ->
                Surface(
                    shape = MaterialTheme.shapes.small,
                    color = MaterialTheme.colorScheme.surface,
                    modifier = Modifier.weight(1f),
                ) {
                    Text(
                        text = step,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(vertical = 11.dp),
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                    )
                }
            }
        }
        Surface(
            shape = MaterialTheme.shapes.medium,
            color = MaterialTheme.colorScheme.surface,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(text = "作答前请确认", style = MaterialTheme.typography.titleSmall)
                Text(
                    text = "结果仅作健康参考，不替代医生面诊；孕产期、慢性病用药期请以医生意见为准。",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }
        }
        Button(onClick = onStart, modifier = Modifier.fillMaxWidth().padding(top = 14.dp, bottom = 16.dp)) {
            Text(text = "开始评测")
        }
    }
}

@Composable
private fun AdvisorQuiz(index: Int, onPrev: () -> Unit, onPick: (Int) -> Unit, onSkip: () -> Unit) {
    val question = DEMO_QUESTIONS[index]
    Column(modifier = Modifier.fillMaxSize().padding(top = 14.dp)) {
        LinearProgressIndicator(
            progress = { index.toFloat() / DEMO_QUESTIONS.size },
            modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(999.dp)),
            color = MaterialTheme.colorScheme.primary,
            trackColor = MaterialTheme.colorScheme.surfaceVariant,
        )
        Row(modifier = Modifier.fillMaxWidth().padding(top = 10.dp)) {
            Text(
                text = "第 ${index + 1} 题 / 共 ${DEMO_QUESTIONS.size} 题（演示）",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(modifier = Modifier.weight(1f))
            Text(
                text = "按最近三个月",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Text(
            text = question.text,
            style = MaterialTheme.typography.titleLarge,
            modifier = Modifier.padding(top = 14.dp, bottom = 6.dp),
        )
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            question.options.forEachIndexed { optionIndex, option ->
                Surface(
                    onClick = { onPick(optionIndex) },
                    shape = MaterialTheme.shapes.medium,
                    color = MaterialTheme.colorScheme.surface,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 15.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(text = option, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                        Box(
                            modifier = Modifier.size(26.dp).clip(RoundedCornerShape(9.dp))
                                .background(MaterialTheme.colorScheme.primaryContainer),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = "${optionIndex + 1}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                            )
                        }
                    }
                }
            }
        }
        Row(modifier = Modifier.fillMaxWidth().padding(top = 16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
            OutlinedButton(onClick = onPrev, enabled = index > 0) { Text(text = "上一题") }
            TextButton(onClick = onSkip) { Text(text = "跳过") }
        }
    }
}

@Composable
private fun AdvisorResult(adviceOpen: Boolean, onOpenAdvice: () -> Unit, onBackHome: () -> Unit) {
    Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(vertical = 12.dp)) {
        Text(
            text = "2026-12-01 体质评测结果",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Surface(
            shape = MaterialTheme.shapes.medium,
            color = MaterialTheme.colorScheme.surface,
            modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
        ) {
            Column(modifier = Modifier.padding(14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = "近期易疲乏、入睡偏晚、手脚偏凉",
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                Text(
                    text = "主诉 · 近三个月（演示）",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        ResultFigure()

        Surface(
            shape = MaterialTheme.shapes.medium,
            color = MaterialTheme.colorScheme.surface,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Row(modifier = Modifier.padding(vertical = 14.dp)) {
                listOf("32" to "年龄", "172cm" to "身高", "65kg" to "体重").forEachIndexed { index, metric ->
                    MetricCell(value = metric.first, label = metric.second, modifier = Modifier.weight(1f))
                    if (index < 2) {
                        Box(
                            modifier = Modifier.width(1.dp).height(30.dp)
                                .background(MaterialTheme.colorScheme.outlineVariant),
                        )
                    }
                }
            }
        }

        Surface(
            shape = MaterialTheme.shapes.medium,
            color = MaterialTheme.colorScheme.surface,
            modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
        ) {
            Text(
                text = "体质：平和质偏气虚",
                style = MaterialTheme.typography.titleSmall,
                modifier = Modifier.padding(16.dp),
            )
        }

        Button(onClick = onOpenAdvice, modifier = Modifier.fillMaxWidth().padding(top = 12.dp)) {
            Text(text = if (adviceOpen) "建议已展开" else "健康建议")
        }

        Text(text = "各项分值", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 18.dp))
        Column(modifier = Modifier.padding(top = 8.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
            DEMO_DIMS.forEach { (name, score) ->
                DimRow(name = name, score = score)
            }
        }

        if (adviceOpen) {
            AdviceCards()
        }

        Button(onClick = {}, enabled = false, modifier = Modifier.fillMaxWidth().padding(top = 16.dp)) {
            Text(text = "完整报告（接入真实评测后开放）")
        }
        OutlinedButton(onClick = onBackHome, modifier = Modifier.fillMaxWidth().padding(top = 10.dp, bottom = 16.dp)) {
            Text(text = "返回首页")
        }
        Text(
            text = "量表结果仅作健康参考，不构成诊疗建议。",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun ResultFigure() {
    Box(modifier = Modifier.fillMaxWidth().height(340.dp)) {
        Canvas(modifier = Modifier.align(Alignment.Center).size(300.dp)) {
            drawCircle(
                color = Color(0xFFD8E4D4),
                radius = size.minDimension / 2f,
                style = Stroke(
                    width = 1.dp.toPx(),
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(6f, 6f)),
                ),
            )
        }
        Image(
            painter = painterResource(id = R.drawable.advisor_avatar),
            contentDescription = "养生顾问形象",
            contentScale = ContentScale.Fit,
            modifier = Modifier.align(Alignment.BottomCenter).height(300.dp),
        )
        Column(
            modifier = Modifier.align(Alignment.CenterStart).width(104.dp),
            verticalArrangement = Arrangement.spacedBy(38.dp),
        ) {
            FigureTag(headline = "易疲乏", detail = "气虚 58")
            FigureTag(headline = "入睡偏晚", detail = "作息")
        }
        Column(
            modifier = Modifier.align(Alignment.CenterEnd).width(104.dp),
            horizontalAlignment = Alignment.End,
            verticalArrangement = Arrangement.spacedBy(38.dp),
        ) {
            FigureTag(headline = "手脚偏凉", detail = "阳虚 41")
            FigureTag(headline = "口干", detail = "阴虚 46")
        }
    }
}

@Composable
private fun FigureTag(headline: String, detail: String) {
    Column {
        Text(
            text = headline,
            style = MaterialTheme.typography.titleSmall,
            color = MaterialTheme.colorScheme.onPrimaryContainer,
        )
        Text(
            text = detail,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun MetricCell(value: String, label: String, modifier: Modifier) {
    Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(text = value, style = MaterialTheme.typography.titleMedium)
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun DimRow(name: String, score: Int) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(
            text = name,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.width(40.dp),
        )
        Box(
            modifier = Modifier.weight(1f).height(10.dp).clip(RoundedCornerShape(999.dp))
                .background(MaterialTheme.colorScheme.surfaceVariant),
        ) {
            Box(
                modifier = Modifier.fillMaxWidth(score / 100f).height(10.dp).clip(RoundedCornerShape(999.dp))
                    .background(MaterialTheme.colorScheme.primary),
            )
        }
        Text(
            text = "$score",
            style = MaterialTheme.typography.bodySmall,
            modifier = Modifier.width(32.dp).padding(start = 8.dp),
            textAlign = androidx.compose.ui.text.style.TextAlign.End,
        )
    }
}

@Composable
private fun AdviceCards() {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(top = 12.dp)) {
        listOf(
            "饮食" to "主食里加一份谷物，早餐保证蛋白质；少喝含糖饮料。",
            "作息" to "固定入睡与起床时间，午休不超过 30 分钟。",
            "活动" to "每周 3 次快走或八段锦，每次 20–30 分钟。",
        ).forEach { (title, detail) ->
            Surface(
                shape = MaterialTheme.shapes.medium,
                color = MaterialTheme.colorScheme.surface,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Text(
                        text = detail,
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(top = 4.dp),
                    )
                }
            }
        }
    }
}
