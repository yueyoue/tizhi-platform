package com.tizhi.core.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlin.math.cos
import kotlin.math.sin

/**
 * 时辰圆弧表盘：整圈 12 段（一个时辰 30°），当前时辰段高亮，中间显示时间与时辰。
 *
 * 与 Flutter Demo 的 1/4 圆弧不同，这里按十二时辰均分整圈，指针位置与真实时间一致。
 */
@Composable
fun ShiChenClock(
    hour: Int,
    minute: Int,
    shichen: String,
    modifier: Modifier = Modifier,
) {
    val track = MaterialTheme.colorScheme.primaryContainer
    val accent = MaterialTheme.colorScheme.primary
    val hint = MaterialTheme.colorScheme.onSurfaceVariant

    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val strokeWidth = 5.dp.toPx()
            val radius = (size.minDimension - strokeWidth) / 2f
            val cx = center.x
            val cy = center.y
            val segment = 360f / 12f
            val current = ((hour + 1) / 2) % 12

            drawCircle(
                color = track,
                radius = radius,
                center = Offset(cx, cy),
                style = Stroke(width = strokeWidth),
            )
            drawArc(
                color = accent,
                startAngle = -90f + current * segment,
                sweepAngle = segment - 3f,
                useCenter = false,
                topLeft = Offset(cx - radius, cy - radius),
                size = Size(radius * 2f, radius * 2f),
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round),
            )

            val outer = radius - strokeWidth * 1.1f
            val inner = radius - strokeWidth * 2.8f
            for (i in 0 until 12) {
                val radians = Math.toRadians((-90f + i * segment).toDouble())
                val cosValue = cos(radians).toFloat()
                val sinValue = sin(radians).toFloat()
                drawLine(
                    color = track,
                    start = Offset(cx + inner * cosValue, cy + inner * sinValue),
                    end = Offset(cx + outer * cosValue, cy + outer * sinValue),
                    strokeWidth = 1.4.dp.toPx(),
                    cap = StrokeCap.Round,
                )
            }
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = "%02d:%02d".format(hour, minute),
                style = MaterialTheme.typography.labelLarge,
                color = accent,
            )
            Text(
                text = shichen,
                style = MaterialTheme.typography.labelMedium,
                color = hint,
            )
        }
    }
}

/** 体质分值条：左侧维度名、中间进度、右侧分值。 */
@Composable
fun ScoreBar(
    label: String,
    value: Int,
    modifier: Modifier = Modifier,
) {
    val safe = value.coerceIn(0, 100)
    Row(
        modifier = modifier.fillMaxWidth().padding(vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.width(42.dp),
        )
        Box(
            modifier = Modifier
                .weight(1f)
                .height(9.dp)
                .clip(RoundedCornerShape(99.dp))
                .background(MaterialTheme.colorScheme.primaryContainer),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxHeight()
                    .fillMaxWidth(safe / 100f)
                    .clip(RoundedCornerShape(99.dp))
                    .background(MaterialTheme.colorScheme.primary),
            )
        }
        Text(
            text = safe.toString(),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.End,
            modifier = Modifier.width(32.dp),
        )
    }
}

/** 进度圆环：用于今日计划完成度。 */
@Composable
fun ProgressRing(
    progress: Float,
    title: String,
    caption: String,
    modifier: Modifier = Modifier,
) {
    val safe = progress.coerceIn(0f, 1f)
    val track = MaterialTheme.colorScheme.primaryContainer
    val accent = MaterialTheme.colorScheme.primary
    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val strokeWidth = 10.dp.toPx()
            val radius = (size.minDimension - strokeWidth) / 2f
            drawCircle(
                color = track,
                radius = radius,
                style = Stroke(width = strokeWidth),
            )
            drawArc(
                color = accent,
                startAngle = -90f,
                sweepAngle = 360f * safe,
                useCenter = false,
                topLeft = Offset(center.x - radius, center.y - radius),
                size = Size(radius * 2f, radius * 2f),
                style = Stroke(width = strokeWidth, cap = StrokeCap.Round),
            )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.primary,
            )
            Text(
                text = caption,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
