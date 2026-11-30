package com.tizhi.core.design

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * 设计系统（UI v2 / A2 配色）：浅灰绿背景 + 白卡 + 深绿主色。
 * 色板来源：预览稿 `中医体质平台-UI预览-v2.html`。
 */
private val TizhiLightColors = lightColorScheme(
    primary = Color(0xFF2E6B50),
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFE9F1E7),
    onPrimaryContainer = Color(0xFF244E3C),
    secondary = Color(0xFF4E7A61),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFF1F6EF),
    onSecondaryContainer = Color(0xFF244E3C),
    background = Color(0xFFF3F6F1),
    onBackground = Color(0xFF1B211D),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF1B211D),
    surfaceVariant = Color(0xFFF1F6EF),
    onSurfaceVariant = Color(0xFF6B756C),
    outline = Color(0xFFE7EDE4),
    outlineVariant = Color(0xFFEEF3EC),
    error = Color(0xFFB5432F),
    onError = Color(0xFFFFFFFF),
    errorContainer = Color(0xFFFBEDE8),
    onErrorContainer = Color(0xFFB5432F),
)

private val TizhiTypography = Typography(
    headlineSmall = TextStyle(fontSize = 25.sp, lineHeight = 33.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.2.sp),
    titleLarge = TextStyle(fontSize = 21.sp, lineHeight = 28.sp, fontWeight = FontWeight.Bold),
    titleMedium = TextStyle(fontSize = 18.sp, lineHeight = 25.sp, fontWeight = FontWeight.SemiBold),
    titleSmall = TextStyle(fontSize = 15.sp, lineHeight = 21.sp, fontWeight = FontWeight.SemiBold),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 26.sp),
    bodyMedium = TextStyle(fontSize = 15.sp, lineHeight = 24.sp),
    bodySmall = TextStyle(fontSize = 12.5.sp, lineHeight = 19.sp),
    labelLarge = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold),
    labelMedium = TextStyle(fontSize = 12.5.sp, lineHeight = 18.sp),
)

private val TizhiShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

/** 演示期固定浅色方案（设计稿为浅色），不跟随系统深色。 */
@Composable
fun TizhiTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = TizhiLightColors,
        typography = TizhiTypography,
        shapes = TizhiShapes,
        content = content,
    )
}
