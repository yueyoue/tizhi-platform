package com.tizhi.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.tizhi.core.common.PrivacyConsentGate
import com.tizhi.core.common.PrivacyPolicyVersion
import com.tizhi.core.design.TizhiIcons
import com.tizhi.core.design.TizhiTheme
import com.tizhi.core.network.AccessTokenProvider
import com.tizhi.core.network.ApiHttp
import com.tizhi.core.network.AuthApi
import com.tizhi.core.network.CartApi
import com.tizhi.core.network.ConsentApi
import com.tizhi.core.network.HttpAuthApi
import com.tizhi.core.network.HttpCartApi
import com.tizhi.core.network.HttpConsentApi
import com.tizhi.core.network.HttpLogisticsApi
import com.tizhi.core.network.HttpOrderApi
import com.tizhi.core.network.HttpPaymentApi
import com.tizhi.core.network.HttpPrivacyPolicyApi
import com.tizhi.core.network.HttpQualificationsApi
import com.tizhi.core.network.HttpStorefrontApi
import com.tizhi.core.network.LogisticsApi
import com.tizhi.core.network.OrderApi
import com.tizhi.core.network.PaymentApi
import com.tizhi.core.network.PrivacyPolicyApi
import com.tizhi.core.network.QualificationsApi
import com.tizhi.core.network.StorefrontApi
import com.tizhi.feature.advice.AdviceScreen
import com.tizhi.feature.advice.FoodListScreen
import com.tizhi.feature.checkout.CartScreen
import com.tizhi.feature.checkout.CheckoutScreen
import com.tizhi.feature.checkout.PaymentScreen
import com.tizhi.feature.orders.OrderDetailScreen
import com.tizhi.feature.orders.OrderListScreen
import com.tizhi.feature.result.ResultScreen
import com.tizhi.feature.store.ProductDetailScreen
import com.tizhi.feature.store.StoreListScreen
import kotlinx.coroutines.launch

/** 演示账号（服务端 `DEMO_LOGIN_ENABLED=true` 时才可用） */
const val DEMO_PHONE = "13900000000"

private val TOP_LEVEL_ROUTES = setOf("home", "knowledge", "store", "mine")

private data class TabSpec(
    val route: String,
    val label: String,
    val icon: ImageVector,
)

/** UI v3：去掉底部居中的浮动咨询入口，顾问从首页「问顾问 / 测体质」进入 */
private val TABS = listOf(
    TabSpec("home", "首页", TizhiIcons.Home),
    TabSpec("knowledge", "知识", TizhiIcons.Knowledge),
    TabSpec("store", "商城", TizhiIcons.Store),
    TabSpec("mine", "我的", TizhiIcons.Mine),
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val session = SessionStore(this)
        val consentStore = PrivacyConsentStore(this)
        val http = ApiHttp(
            baseUrl = BuildConfig.API_BASE_URL,
            tokenProvider = AccessTokenProvider { session.accessToken() },
        )
        val authApi = HttpAuthApi(http)
        val consentApi = HttpConsentApi(http)
        val storefrontApi = HttpStorefrontApi(http)
        val cartApi = HttpCartApi(http)
        val orderApi = HttpOrderApi(http)
        val paymentApi = HttpPaymentApi(http)
        val logisticsApi = HttpLogisticsApi(http)
        val qualificationsApi = HttpQualificationsApi(http)
        val privacyPolicyApi = HttpPrivacyPolicyApi(http)
        setContent {
            TizhiTheme {
                // 同意判定只读本地 SharedPreferences：未同意时 DemoRoot 不进入组合，
                // 演示登录（首个网络请求）与设备号生成都不会发生（A9）。
                var consentGranted by remember {
                    mutableStateOf(!PrivacyConsentGate.requiresConsent(consentStore.agreedVersion()))
                }
                // 开屏位于同意门闩之后：同意前只弹政策页、零网络请求（A9）；
                // 开屏本身为本地品牌位，关闭/超时后才进入 DemoRoot 发起登录（A11）。
                var splashDismissed by remember { mutableStateOf(false) }
                when {
                    !consentGranted -> PrivacyConsentGateScreen(
                        onAgree = {
                            consentStore.agree()
                            consentGranted = true
                        },
                        onDecline = { this@MainActivity.finish() },
                    )

                    !splashDismissed -> SplashAdScreen(onDismiss = { splashDismissed = true })

                    else -> Surface(
                        modifier = Modifier.fillMaxSize(),
                        color = MaterialTheme.colorScheme.background,
                    ) {
                        DemoRoot(
                            session = session,
                            consentApi = consentApi,
                            authApi = authApi,
                            storefrontApi = storefrontApi,
                            cartApi = cartApi,
                            orderApi = orderApi,
                            paymentApi = paymentApi,
                            logisticsApi = logisticsApi,
                            qualificationsApi = qualificationsApi,
                            privacyPolicyApi = privacyPolicyApi,
                        )
                    }
                }
            }
        }
    }
}

private sealed interface SessionState {
    data object Loading : SessionState

    data object Ready : SessionState

    data class Failed(val message: String) : SessionState
}

@Composable
private fun DemoRoot(
    session: SessionStore,
    consentApi: ConsentApi,
    authApi: AuthApi,
    storefrontApi: StorefrontApi,
    cartApi: CartApi,
    orderApi: OrderApi,
    paymentApi: PaymentApi,
    logisticsApi: LogisticsApi,
    qualificationsApi: QualificationsApi,
    privacyPolicyApi: PrivacyPolicyApi,
) {
    var state by remember { mutableStateOf<SessionState>(SessionState.Loading) }
    val scope = rememberCoroutineScope()

    /** 本地同意后把 privacy_policy 版本提交服务端留痕（T1.3），健康数据不在此打包 */
    suspend fun recordConsent() {
        consentApi.grantPrivacyPolicy(PrivacyPolicyVersion.CURRENT)
    }

    suspend fun login() {
        state = SessionState.Loading
        runCatching {
            val tokens = authApi.demoLogin(DEMO_PHONE, session.deviceId())
            session.save(tokens)
            recordConsent()
        }
            .onSuccess { state = SessionState.Ready }
            .onFailure { failure ->
                state = SessionState.Failed(failure.message ?: "演示登录或同意留痕失败")
            }
    }

    LaunchedEffect(Unit) {
        if (session.accessToken().isNullOrBlank()) {
            login()
        } else {
            runCatching { recordConsent() }
                .onSuccess { state = SessionState.Ready }
                .onFailure { failure ->
                    state = SessionState.Failed(
                        failure.message?.let { "隐私政策同意留痕失败：$it" }
                            ?: "隐私政策同意留痕失败",
                    )
                }
        }
    }

    when (val current = state) {
        is SessionState.Loading -> Text(
            text = "正在进入演示账号…",
            modifier = Modifier.padding(16.dp),
            style = MaterialTheme.typography.bodyMedium,
        )

        is SessionState.Failed -> LoginFailure(
            message = current.message,
            onRetry = { scope.launch { login() } },
        )

        is SessionState.Ready -> TizhiNavHost(
            storefrontApi = storefrontApi,
            cartApi = cartApi,
            orderApi = orderApi,
            paymentApi = paymentApi,
            logisticsApi = logisticsApi,
            qualificationsApi = qualificationsApi,
            privacyPolicyApi = privacyPolicyApi,
            accessToken = session.accessToken(),
        )
    }
}

@Composable
private fun LoginFailure(message: String, onRetry: () -> Unit) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text(
            text = "演示登录失败",
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.error,
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(text = message, style = MaterialTheme.typography.bodyMedium)
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = "请确认服务端已设置 DEMO_LOGIN_ENABLED=true，且设备可访问 ${BuildConfig.API_BASE_URL}",
            style = MaterialTheme.typography.bodySmall,
        )
        Spacer(modifier = Modifier.height(16.dp))
        Button(onClick = onRetry) { Text(text = "重试") }
    }
}

@Composable
fun TizhiNavHost(
    storefrontApi: StorefrontApi,
    cartApi: CartApi,
    orderApi: OrderApi,
    paymentApi: PaymentApi,
    logisticsApi: LogisticsApi,
    qualificationsApi: QualificationsApi,
    privacyPolicyApi: PrivacyPolicyApi,
    accessToken: String?,
) {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val route = backStackEntry?.destination?.route
    val showTabs = route != null && route in TOP_LEVEL_ROUTES

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            if (showTabs) {
                TizhiBottomBar(selected = route.orEmpty(), onSelect = { target ->
                    navController.navigate(target) {
                        popUpTo(navController.graph.startDestinationId) { saveState = true }
                        launchSingleTop = true
                        restoreState = true
                    }
                })
            }
        },
    ) { padding ->
        NavHost(
            navController = navController,
            startDestination = "home",
            modifier = Modifier.padding(padding),
        ) {
            composable("home") {
                HomeScreen(
                    onStartAssessment = { navController.navigate("advisor") },
                    onOpenKnowledge = { navController.navigate("knowledge") },
                    onOpenArticle = { id -> navController.navigate("knowledge/$id") },
                    onOpenStore = { navController.navigate("store") },
                    onOpenPlan = { navController.navigate("plan") },
                )
            }
            composable("plan") {
                TodayPlanScreen(onBack = { navController.popBackStack() })
            }
            composable("knowledge") {
                KnowledgeScreen(onOpenArticle = { id -> navController.navigate("knowledge/$id") })
            }
            composable(
                route = "knowledge/{articleId}",
                arguments = listOf(navArgument("articleId") { type = NavType.StringType }),
            ) { entry ->
                KnowledgeDetailScreen(
                    articleId = entry.arguments?.getString("articleId").orEmpty(),
                    onBack = { navController.popBackStack() },
                )
            }
            composable("advisor") {
                AdvisorScreen(
                    onFinished = {},
                    onBackHome = { navController.navigate("home") },
                )
            }
            composable("store") {
                StoreListScreen(
                    api = storefrontApi,
                    onOpenProduct = { productId -> navController.navigate("store/$productId") },
                )
            }
            composable(
                route = "store/{productId}",
                arguments = listOf(navArgument("productId") { type = NavType.StringType }),
            ) { entry ->
                ProductDetailScreen(
                    api = storefrontApi,
                    cartApi = cartApi,
                    productId = entry.arguments?.getString("productId").orEmpty(),
                    onBack = { navController.popBackStack() },
                    onOpenCart = { navController.navigate("cart") },
                    onOpenQualifications = { navController.navigate("about") },
                )
            }
            composable("cart") {
                CartScreen(api = cartApi, onCheckout = { navController.navigate("checkout") })
            }
            composable("checkout") {
                CheckoutScreen(
                    orderApi = orderApi,
                    paymentApi = paymentApi,
                    onPaid = { orderId, paymentId, amount ->
                        navController.navigate("pay/$orderId/$paymentId/$amount")
                    },
                    onBack = { navController.popBackStack() },
                )
            }
            composable(
                route = "pay/{orderId}/{paymentId}/{amountCents}",
                arguments = listOf(
                    navArgument("orderId") { type = NavType.StringType },
                    navArgument("paymentId") { type = NavType.StringType },
                    navArgument("amountCents") { type = NavType.IntType },
                ),
            ) { entry ->
                PaymentScreen(
                    paymentApi = paymentApi,
                    orderId = entry.arguments?.getString("orderId").orEmpty(),
                    initialPaymentId = entry.arguments?.getString("paymentId").orEmpty(),
                    amountCents = entry.arguments?.getInt("amountCents") ?: 0,
                    onFinish = {
                        navController.navigate("store") {
                            popUpTo("store") { inclusive = false }
                            launchSingleTop = true
                        }
                    },
                    onViewOrder = {
                        navController.navigate("orders/${entry.arguments?.getString("orderId").orEmpty()}") {
                            popUpTo("store") { inclusive = false }
                            launchSingleTop = true
                        }
                    },
                )
            }
            composable("orders") {
                OrderListScreen(
                    api = orderApi,
                    onOpenOrder = { id -> navController.navigate("orders/$id") },
                )
            }
            composable(
                route = "orders/{orderId}",
                arguments = listOf(navArgument("orderId") { type = NavType.StringType }),
            ) { entry ->
                OrderDetailScreen(
                    orderApi = orderApi,
                    paymentApi = paymentApi,
                    logisticsApi = logisticsApi,
                    orderId = entry.arguments?.getString("orderId").orEmpty(),
                    onBack = { navController.popBackStack() },
                    onPay = { orderId, paymentId, amount ->
                        navController.navigate("pay/$orderId/$paymentId/$amount")
                    },
                )
            }
            composable("mine") {
                MineScreen(
                    onOpenOrders = { navController.navigate("orders") },
                    onOpenAbout = { navController.navigate("about") },
                    onOpenPrivacyPolicy = { navController.navigate("privacy-policy") },
                )
            }
            composable("about") {
                AboutScreen(
                    api = qualificationsApi,
                    onBack = { navController.popBackStack() },
                    onOpenPrivacyPolicy = { navController.navigate("privacy-policy") },
                )
            }
            composable("privacy-policy") {
                PrivacyPolicyScreen(
                    api = privacyPolicyApi,
                    onBack = { navController.popBackStack() },
                )
            }
            composable(
                route = "result/{sessionId}",
                arguments = listOf(navArgument("sessionId") { type = NavType.StringType }),
            ) { entry ->
                ResultScreen(
                    baseUrl = BuildConfig.API_BASE_URL,
                    sessionId = entry.arguments?.getString("sessionId").orEmpty(),
                    token = accessToken,
                    onOpenAdvice = { navController.navigate("advice") },
                )
            }
            composable("advice") {
                AdviceScreen(onOpenFoods = { navController.navigate("advice/foods") })
            }
            composable("advice/foods") { FoodListScreen() }
        }
    }
}

@Composable
private fun TizhiBottomBar(selected: String, onSelect: (String) -> Unit) {
    Surface(
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 8.dp,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().navigationBarsPadding().height(62.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            TABS.forEach { tab ->
                TabItem(tab = tab, active = tab.route == selected, modifier = Modifier.weight(1f)) {
                    onSelect(tab.route)
                }
            }
        }
    }
}

@Composable
private fun TabItem(tab: TabSpec, active: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Column(
        modifier = modifier.clickable(onClick = onClick).padding(vertical = 8.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(
            imageVector = tab.icon,
            contentDescription = tab.label,
            tint = if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.size(22.dp),
        )
        Text(
            text = tab.label,
            style = MaterialTheme.typography.labelMedium,
            color = if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 3.dp),
        )
    }
}
