package com.tizhi.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.tizhi.core.design.TizhiTheme
import com.tizhi.feature.advice.AdviceScreen
import com.tizhi.feature.advice.FoodListScreen
import com.tizhi.feature.assessment.AssessmentScreen
import com.tizhi.feature.result.ResultScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            TizhiTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    TizhiNavHost()
                }
            }
        }
    }
}

@Composable
fun TizhiNavHost() {
    val navController = rememberNavController()
    NavHost(navController = navController, startDestination = "assessment") {
        composable("assessment") {
            AssessmentScreen(
                onSubmitted = { sessionId -> navController.navigate("result/$sessionId") },
            )
        }
        composable(
            route = "result/{sessionId}",
            arguments = listOf(navArgument("sessionId") { type = NavType.StringType }),
        ) { entry ->
            ResultScreen(
                baseUrl = BuildConfig.API_BASE_URL,
                sessionId = entry.arguments?.getString("sessionId").orEmpty(),
                onOpenAdvice = { navController.navigate("advice") },
            )
        }
        composable("advice") {
            AdviceScreen(onOpenFoods = { navController.navigate("advice/foods") })
        }
        composable("advice/foods") { FoodListScreen() }
        composable("mine") { MinePlaceholderScreen() }
    }
}

@Composable
fun MinePlaceholderScreen() {
    Column(modifier = Modifier.padding(16.dp)) {
        Text(text = "我的（占位）")
    }
}
