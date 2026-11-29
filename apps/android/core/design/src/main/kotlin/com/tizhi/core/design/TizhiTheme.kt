package com.tizhi.core.design

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = Color(0xFF2E7D5B),
    onPrimary = Color.White,
    secondary = Color(0xFF8F6E4F),
    background = Color(0xFFF7F5F0),
    surface = Color.White,
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFF7FCBA8),
    secondary = Color(0xFFD2B28E),
)

/** 全局主题（配色为养生调性占位，视觉稿到位后仅换色板） */
@Composable
fun TizhiTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content,
    )
}
