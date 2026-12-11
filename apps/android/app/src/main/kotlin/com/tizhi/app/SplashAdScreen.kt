package com.tizhi.app

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.tizhi.core.common.SplashAdPolicy
import com.tizhi.core.design.TizhiIcons
import kotlinx.coroutines.delay

/**
 * 开屏位（需求 §4.7-1 / A11 /《互联网弹窗信息推送服务管理规定》第五、八条）。
 *
 * 一期未接入任何第三方广告 SDK：本页为本地品牌位，不联网、不采集、不加载远程素材。
 * 三条合规硬线由 [SplashAdPolicy] 固化：
 * 1. 左上角常驻显著「广告」标识；
 * 2. 右上角常驻「关闭」按钮，点击立即关闭，无需等待倒计时；
 * 3. 不注册加速度传感器（无摇一摇）、广告主体不设 clickable（无误触跳转）。
 *
 * 倒计时只是自动关闭兜底，用户随时可提前一键关闭。
 */
@Composable
fun SplashAdScreen(onDismiss: () -> Unit) {
    // 把合规契约写进代码：策略一旦被改坏（例如打开摇一摇），这里立刻失败，强制同步 UI。
    check(
        SplashAdPolicy.isCompliant(
            adLabelShown = true,
            closeButtonShown = true,
            shakeJumpEnabled = SplashAdPolicy.SHAKE_TO_JUMP_ENABLED,
            clickThroughEnabled = SplashAdPolicy.CLICK_THROUGH_ENABLED,
        ),
    ) { "开屏合规硬线未满足：广告标识、一键关闭、无摇一摇、无误触跳转必须同时成立" }

    var remaining by remember { mutableStateOf(SplashAdPolicy.AUTO_CLOSE_SECONDS) }
    LaunchedEffect(Unit) {
        repeat(SplashAdPolicy.AUTO_CLOSE_SECONDS) {
            delay(1_000L)
            remaining -= 1
        }
        onDismiss()
    }

    Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.primary) {
        Box(modifier = Modifier.fillMaxSize()) {
            // 品牌主体：纯本地绘制，刻意不设置 clickable，避免误触跳转。
            Column(
                modifier = Modifier.fillMaxSize().padding(32.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.size(96.dp),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = TizhiIcons.Heart,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(56.dp),
                        )
                    }
                }
                Spacer(modifier = Modifier.height(24.dp))
                Text(
                    text = stringResource(id = R.string.app_name),
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.onPrimary,
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "辨体质 · 知宜忌",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.85f),
                )
            }

            // 显著广告标识：常驻左上角，浅色胶囊与主色形成对比，不可折叠。
            Surface(
                modifier = Modifier.align(Alignment.TopStart).padding(16.dp),
                shape = MaterialTheme.shapes.extraSmall,
                color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.22f),
            ) {
                Text(
                    text = SplashAdPolicy.AD_LABEL,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                )
            }

            // 一键关闭：常驻右上角，从第一帧即可点击，不等待倒计时。
            Button(
                onClick = onDismiss,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(16.dp)
                    .size(width = 92.dp, height = 48.dp),
                shape = MaterialTheme.shapes.extraSmall,
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.22f),
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                ),
            ) {
                Text(text = "${SplashAdPolicy.CLOSE_LABEL} ${remaining}s")
            }
        }
    }
}
