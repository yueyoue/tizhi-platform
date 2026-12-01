@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.tizhi.app

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.tizhi.core.design.ScoreBar
import com.tizhi.core.design.TizhiIcons

private enum class AdvisorPhase { INTRO, QUIZ, RESULT }

private data class QuizQuestion(val text: String, val options: List<String>)

private val DEMO_QUESTIONS = listOf(
    QuizQuestion("你是否容易疲惫乏力？", listOf("很少", "偶尔", "经常", "总是")),
    QuizQuestion("你的入睡情况如何？", listOf("入睡很快", "偶尔晚睡", "经常晚睡", "失眠难睡")),
    QuizQuestion("手脚是否容易发凉？", listOf("温热", "微凉", "经常凉", "常年冰凉")),
    QuizQuestion("口干舌燥的情况？", listOf("无", "偶尔", "经常", "持续口干")),
    QuizQuestion("你的饮食偏好是？", listOf("喜温热", "喜凉食", "无偏好", "喜辛辣")),
)

/**
 * 养生顾问（UI v3）：介绍 → 5 题演示问卷 → 体质结果。
 *
 * 结果数据为演示值；接 `/v1/assessments` 后替换为真实评分。
 */
@Composable
fun AdvisorScreen(onFinished: () -> Unit, onBackHome: () -> Unit) {
    var phase by remember { mutableStateOf(AdvisorPhase.INTRO) }
    var step by remember { mutableStateOf(0) }
    var answers by remember { mutableStateOf(List(DEMO_QUESTIONS.size) { -1 }) }

    fun choose(option: Int) {
        answers = answers.toMutableList().also { list -> list[step] = option }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        when (phase) {
            AdvisorPhase.INTRO -> AdvisorIntro(
                onBackHome = onBackHome,
                onStart = {
                    step = 0
                    phase = AdvisorPhase.QUIZ
                },
            )

            AdvisorPhase.QUIZ -> AdvisorQuiz(
                step = step,
                selected = answers[step],
                onSelect = { option -> choose(option) },
                onPrev = { if (step > 0) step -= 1 },
                onNext = {
                    if (step < DEMO_QUESTIONS.size - 1) {
                        step += 1
                    } else {
                        phase = AdvisorPhase.RESULT
                        onFinished()
                    }
                },
                onExit = { phase = AdvisorPhase.INTRO },
            )

            AdvisorPhase.RESULT -> AdvisorResult(
                onBackHome = onBackHome,
                onRestart = {
                    answers = List(DEMO_QUESTIONS.size) { -1 }
                    step = 0
                    phase = AdvisorPhase.QUIZ
                },
            )
        }
    }
}

@Composable
private fun AdvisorIntro(onBackHome: () -> Unit, onStart: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Surface(onClick = onBackHome, shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.surface) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        imageVector = TizhiIcons.Home,
                        contentDescription = "返回首页",
                        tint = MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.size(16.dp),
                    )
                    Spacer(modifier = Modifier.width(5.dp))
                    Text(text = "首页", style = MaterialTheme.typography.labelLarge)
                }
            }
        }

        Spacer(modifier = Modifier.height(18.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Image(
                painter = painterResource(id = R.drawable.advisor_avatar),
                contentDescription = "养生顾问",
                contentScale = ContentScale.Crop,
                modifier = Modifier.size(66.dp).clip(CircleShape),
            )
            Spacer(modifier = Modifier.width(12.dp))
            Column {
                Text(text = "养生顾问", style = MaterialTheme.typography.headlineSmall)
                Text(
                    text = "先答 5 题，再给调养建议",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        Spacer(modifier = Modifier.height(18.dp))
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 1.dp,
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(text = "3 分钟了解你的体质倾向", style = MaterialTheme.typography.titleMedium)
                Text(
                    text = "按最近三个月的真实感受作答，不用刻意回忆某一天。题目只用于演示，结果不构成诊断。",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 6.dp),
                )
                Spacer(modifier = Modifier.height(14.dp))
                StepLine("1", "作答", "5 道体质倾向题")
                StepLine("2", "生成结果", "给出体质与分值")
                StepLine("3", "看建议", "饮食、作息、活动")
            }
        }

        Spacer(modifier = Modifier.height(14.dp))
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = MaterialTheme.colorScheme.secondaryContainer,
        ) {
            Text(
                text = "如有明显不适或持续症状，请先到医院就诊，本页内容仅作健康科普。",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSecondaryContainer,
                modifier = Modifier.padding(14.dp),
            )
        }

        Spacer(modifier = Modifier.height(20.dp))
        Button(
            onClick = onStart,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth().height(52.dp),
        ) {
            Text(text = "开始评测", style = MaterialTheme.typography.titleSmall)
        }
    }
}

@Composable
private fun StepLine(number: String, title: String, caption: String) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .size(26.dp)
                .clip(CircleShape)
                .background(MaterialTheme.colorScheme.primaryContainer),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = number,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary,
            )
        }
        Spacer(modifier = Modifier.width(10.dp))
        Text(text = title, style = MaterialTheme.typography.titleSmall)
        Spacer(modifier = Modifier.width(8.dp))
        Text(
            text = caption,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun AdvisorQuiz(
    step: Int,
    selected: Int,
    onSelect: (Int) -> Unit,
    onPrev: () -> Unit,
    onNext: () -> Unit,
    onExit: () -> Unit,
) {
    val question = DEMO_QUESTIONS[step]
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Surface(onClick = onExit, shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.surface) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        imageVector = TizhiIcons.Home,
                        contentDescription = "退出评测",
                        tint = MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.size(16.dp),
                    )
                    Spacer(modifier = Modifier.width(5.dp))
                    Text(text = "退出", style = MaterialTheme.typography.labelLarge)
                }
            }
            Spacer(modifier = Modifier.weight(1f))
            Text(
                text = "第 ${step + 1}/${DEMO_QUESTIONS.size} 题",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        Spacer(modifier = Modifier.height(14.dp))
        LinearProgressIndicator(
            progress = { (step + 1f) / DEMO_QUESTIONS.size },
            modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(99.dp)),
            color = MaterialTheme.colorScheme.primary,
            trackColor = MaterialTheme.colorScheme.primaryContainer,
        )

        Spacer(modifier = Modifier.height(22.dp))
        Text(text = question.text, style = MaterialTheme.typography.titleLarge)

        Column(
            modifier = Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(top = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            question.options.forEachIndexed { index, option ->
                OptionCard(
                    text = option,
                    selected = selected == index,
                    onClick = { onSelect(index) },
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            if (step > 0) {
                OutlinedButton(
                    onClick = onPrev,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.weight(1f).height(50.dp),
                ) {
                    Text(text = "上一题")
                }
            }
            Button(
                onClick = onNext,
                enabled = selected >= 0,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.weight(1f).height(50.dp),
            ) {
                Text(text = if (step == DEMO_QUESTIONS.size - 1) "提交测评" else "下一题")
            }
        }
    }
}

@Composable
private fun OptionCard(text: String, selected: Boolean, onClick: () -> Unit) {
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(16.dp),
        color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
        border = BorderStroke(
            width = if (selected) 1.5.dp else 1.dp,
            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
        ),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 15.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = text,
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.weight(1f),
            )
            if (selected) {
                Icon(
                    imageVector = TizhiIcons.Check,
                    contentDescription = "已选择",
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp),
                )
            }
        }
    }
}

@Composable
private fun AdvisorResult(onBackHome: () -> Unit, onRestart: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Text(text = "体质测评结果", style = MaterialTheme.typography.headlineSmall)
        Text(
            text = "演示数据 · 接入评测接口后替换",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 2.dp),
        )

        Spacer(modifier = Modifier.height(14.dp))
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 1.dp,
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(text = "近期易疲乏、入睡偏晚、手脚偏凉", style = MaterialTheme.typography.titleMedium)
                Text(
                    text = "主诉 · 近三个月（演示）",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 4.dp),
                )
            }
        }

        Spacer(modifier = Modifier.height(14.dp))
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 1.dp,
        ) {
            Column(modifier = Modifier.padding(vertical = 18.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Image(
                    painter = painterResource(id = R.drawable.man_full),
                    contentDescription = "体质形象示意",
                    contentScale = ContentScale.Fit,
                    modifier = Modifier.fillMaxWidth().height(250.dp),
                )
                Spacer(modifier = Modifier.height(14.dp))
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Metric(value = "32", label = "年龄", modifier = Modifier.weight(1f))
                    Box(modifier = Modifier.width(1.dp).height(28.dp).background(MaterialTheme.colorScheme.outline))
                    Metric(value = "172cm", label = "身高", modifier = Modifier.weight(1f))
                    Box(modifier = Modifier.width(1.dp).height(28.dp).background(MaterialTheme.colorScheme.outline))
                    Metric(value = "65kg", label = "体重", modifier = Modifier.weight(1f))
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 1.dp,
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "体质：平和质偏气虚",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
                Text(
                    text = "整体平稳，容易疲劳，恢复偏慢",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 4.dp),
                )
            }
        }

        Spacer(modifier = Modifier.height(14.dp))
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 1.dp,
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(text = "体质分值", style = MaterialTheme.typography.titleSmall)
                Spacer(modifier = Modifier.height(8.dp))
                ScoreBar(label = "气虚", value = 58)
                ScoreBar(label = "阳虚", value = 41)
                ScoreBar(label = "阴虚", value = 46)
            }
        }

        Spacer(modifier = Modifier.height(14.dp))
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 1.dp,
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(text = "调养建议", style = MaterialTheme.typography.titleSmall)
                AdviceLine("饮食：多食山药、小米、黄芪粥，少食生冷寒凉")
                AdviceLine("作息：尽量 23 点前入睡，养护阳气")
                AdviceLine("活动：温和散步、八段锦，避免大汗耗气")
            }
        }

        Spacer(modifier = Modifier.height(16.dp))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            OutlinedButton(
                onClick = onBackHome,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.weight(1f).height(50.dp),
            ) {
                Text(text = "返回首页")
            }
            Button(
                onClick = onRestart,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.weight(1f).height(50.dp),
            ) {
                Text(text = "再测一次")
            }
        }
        Text(
            text = "结果仅作健康科普参考，不构成诊疗建议。",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(vertical = 12.dp),
        )
    }
}

@Composable
private fun Metric(value: String, label: String, modifier: Modifier = Modifier) {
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
private fun AdviceLine(text: String) {
    Row(modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) {
        Text(
            text = "·",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(modifier = Modifier.width(6.dp))
        Text(text = text, style = MaterialTheme.typography.bodyMedium)
    }
}
