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
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.tizhi.core.design.TizhiTheme
import com.tizhi.feature.assessment.AssessmentScreen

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
        composable("assessment") { AssessmentScreen() }
        composable("mine") { MinePlaceholderScreen() }
    }
}

@Composable
fun MinePlaceholderScreen() {
    Column(modifier = Modifier.padding(16.dp)) {
        Text(text = "我的（占位）")
    }
}
