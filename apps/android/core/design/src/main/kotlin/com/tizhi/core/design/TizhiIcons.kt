package com.tizhi.core.design

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathBuilder
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.unit.dp

/**
 * 自绘线性图标（24×24，1.8dp 描边）。
 *
 * 工程未引入 material-icons-extended，图标体积与许可都不划算；这里用 8 个必要图标手绘，
 * 统一黑色描边，由 `Icon(tint = ...)` 着色。
 */
object TizhiIcons {
    val Home: ImageVector by lazy {
        icon("Tizhi.Home") {
            moveTo(5f, 11f)
            lineTo(12f, 5f)
            lineTo(19f, 11f)
            lineTo(19f, 19.5f)
            lineTo(5f, 19.5f)
            close()
        }
    }

    val Knowledge: ImageVector by lazy {
        icon("Tizhi.Knowledge") {
            moveTo(4f, 5f)
            lineTo(10f, 5f)
            lineTo(10f, 19f)
            lineTo(4f, 19f)
            close()
            moveTo(14f, 5f)
            lineTo(20f, 5f)
            lineTo(20f, 15f)
            lineTo(14f, 15f)
            close()
        }
    }

    val Advisor: ImageVector by lazy {
        icon("Tizhi.Advisor") {
            moveTo(12f, 3.2f)
            lineTo(13.9f, 8.4f)
            lineTo(19.5f, 10f)
            lineTo(15.4f, 13.6f)
            lineTo(16.4f, 19.4f)
            lineTo(12f, 16.4f)
            lineTo(7.6f, 19.4f)
            lineTo(8.6f, 13.6f)
            lineTo(4.5f, 10f)
            lineTo(10.1f, 8.4f)
            close()
        }
    }

    val Store: ImageVector by lazy {
        icon("Tizhi.Store") {
            moveTo(5f, 8f)
            lineTo(19f, 8f)
            lineTo(18f, 20f)
            lineTo(6f, 20f)
            close()
            moveTo(9f, 8f)
            lineTo(9f, 6f)
            curveTo(9f, 3.6f, 15f, 3.6f, 15f, 6f)
            lineTo(15f, 8f)
        }
    }

    val Mine: ImageVector by lazy {
        icon("Tizhi.Mine") {
            moveTo(9.4f, 8.4f)
            curveTo(9.4f, 6.1f, 14.6f, 6.1f, 14.6f, 8.4f)
            curveTo(14.6f, 10.7f, 9.4f, 10.7f, 9.4f, 8.4f)
            close()
            moveTo(5.4f, 19.6f)
            curveTo(5.9f, 15.4f, 18.1f, 15.4f, 18.6f, 19.6f)
        }
    }

    val Check: ImageVector by lazy {
        icon("Tizhi.Check") {
            moveTo(5f, 12.5f)
            lineTo(10f, 17.5f)
            lineTo(19f, 7.5f)
        }
    }

    val Clock: ImageVector by lazy {
        icon("Tizhi.Clock") {
            moveTo(12f, 4.2f)
            curveTo(16.3f, 4.2f, 19.8f, 7.7f, 19.8f, 12f)
            curveTo(19.8f, 16.3f, 16.3f, 19.8f, 12f, 19.8f)
            curveTo(7.7f, 19.8f, 4.2f, 16.3f, 4.2f, 12f)
            curveTo(4.2f, 7.7f, 7.7f, 4.2f, 12f, 4.2f)
            close()
            moveTo(12f, 8f)
            lineTo(12f, 12.2f)
            lineTo(15f, 14.2f)
        }
    }

    val Bowl: ImageVector by lazy {
        icon("Tizhi.Bowl") {
            moveTo(4f, 11f)
            lineTo(20f, 11f)
            curveTo(20f, 16.2f, 16.2f, 19.4f, 12f, 19.4f)
            curveTo(7.8f, 19.4f, 4f, 16.2f, 4f, 11f)
            close()
            moveTo(9f, 8.2f)
            curveTo(10f, 7.2f, 14f, 7.2f, 15f, 8.2f)
        }
    }

    /** 心形：健康状态 / 体质入口 */
    val Heart: ImageVector by lazy {
        icon("Tizhi.Heart") {
            moveTo(12f, 20f)
            curveTo(4.2f, 14.6f, 4.2f, 8.6f, 7.6f, 6.6f)
            curveTo(9.6f, 5.4f, 11.4f, 6.3f, 12f, 7.7f)
            curveTo(12.6f, 6.3f, 14.4f, 5.4f, 16.4f, 6.6f)
            curveTo(19.8f, 8.6f, 19.8f, 14.6f, 12f, 20f)
            close()
        }
    }

    /** 对话气泡：问顾问 */
    val Chat: ImageVector by lazy {
        icon("Tizhi.Chat") {
            moveTo(5f, 6f)
            lineTo(19f, 6f)
            lineTo(19f, 15.6f)
            lineTo(10.4f, 15.6f)
            lineTo(6.4f, 19f)
            lineTo(6.4f, 15.6f)
            lineTo(5f, 15.6f)
            close()
            moveTo(9f, 10.8f)
            lineTo(9f, 10.9f)
            moveTo(12f, 10.8f)
            lineTo(12f, 10.9f)
            moveTo(15f, 10.8f)
            lineTo(15f, 10.9f)
        }
    }

    /** 日程：今日计划入口 */
    val Calendar: ImageVector by lazy {
        icon("Tizhi.Calendar") {
            moveTo(5f, 7f)
            lineTo(19f, 7f)
            lineTo(19f, 19.4f)
            lineTo(5f, 19.4f)
            close()
            moveTo(5f, 10.4f)
            lineTo(19f, 10.4f)
            moveTo(9f, 4.6f)
            lineTo(9f, 7f)
            moveTo(15f, 4.6f)
            lineTo(15f, 7f)
        }
    }
}

private fun icon(name: String, block: PathBuilder.() -> Unit): ImageVector =
    ImageVector.Builder(
        name = name,
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f,
    ).apply {
        path(
            fill = null,
            stroke = SolidColor(Color.Black),
            strokeLineWidth = 1.8f,
            strokeLineCap = StrokeCap.Round,
            strokeLineJoin = StrokeJoin.Round,
            pathBuilder = block,
        )
    }.build()
