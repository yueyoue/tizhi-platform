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
 * 设计系统（UI v3 / 薄荷绿国风）：薄荷底 + 白卡 + 墨绿主色。
 *
 * 色板与圆角对齐《中医体质平台-UI预览》薄荷绿版：
 * 主色 #2C5F4F、底色 #F6FBF9、浅薄荷容器 #D9F2E9 / #E8F6F1。
 */
private val TizhiLightColors = lightColorScheme(
    primary = Color(0xFF2C5F4F),
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFD9F2E9),
    onPrimaryContainer = Color(0xFF2C5F4F),
    secondary = Color(0xFF4F8A72),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFE8F6F1),
    onSecondaryContainer = Color(0xFF2C5F4F),
    background = Color(0xFFF6FBF9),
    onBackground = Color(0xFF1F2A26),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF1F2A26),
    surfaceVariant = Color(0xFFE8F6F1),
    onSurfaceVariant = Color(0xFF667772),
    outline = Color(0xFFDCEBE3),
    outlineVariant = Color(0xFFEDF5F0),
    error = Color(0xFFE64340),
    onError = Color(0xFFFFFFFF),
    errorContainer = Color(0xFFFDEBEA),
    onErrorContainer = Color(0xFFB32D2A),
)

private val TizhiTypography = Typography(
    headlineSmall = TextStyle(fontSize = 26.sp, lineHeight = 34.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.2.sp),
    titleLarge = TextStyle(fontSize = 22.sp, lineHeight = 30.sp, fontWeight = FontWeight.Bold),
    titleMedium = TextStyle(fontSize = 18.sp, lineHeight = 25.sp, fontWeight = FontWeight.SemiBold),
    titleSmall = TextStyle(fontSize = 16.sp, lineHeight = 22.sp, fontWeight = FontWeight.SemiBold),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 26.sp),
    bodyMedium = TextStyle(fontSize = 15.sp, lineHeight = 24.sp),
    bodySmall = TextStyle(fontSize = 13.sp, lineHeight = 20.sp),
    labelLarge = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold),
    labelMedium = TextStyle(fontSize = 12.5.sp, lineHeight = 18.sp),
)

private val TizhiShapes = Shapes(
    extraSmall = RoundedCornerShape(10.dp),
    small = RoundedCornerShape(14.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(22.dp),
    extraLarge = RoundedCornerShape(26.dp),
)

@Composable
fun TizhiTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = TizhiLightColors,
        typography = TizhiTypography,
        shapes = TizhiShapes,
        content = content,
    )
}
