plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "com.tizhi.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.tizhi.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
        // 结果页 H5（T2.10）：默认模拟器用 10.0.2.2 访问宿主 API；
        // 真机联调不改代码，传 `-PapiBaseUrl=http://<局域网IP>:3000` 覆盖
        val apiBaseUrl = (project.findProperty("apiBaseUrl") as String?)?.trim()
            ?.takeIf { value -> value.isNotEmpty() }
            ?: "http://10.0.2.2:3000"
        buildConfigField("String", "API_BASE_URL", "\"$apiBaseUrl\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    implementation(project(":core:common"))
    implementation(project(":core:design"))
    implementation(project(":core:network"))
    implementation(project(":feature:assessment"))
    implementation(project(":feature:result"))
    implementation(project(":feature:advice"))
    implementation(project(":feature:store"))
    implementation(project(":feature:checkout"))
    implementation(project(":feature:orders"))

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.kotlinx.coroutines.android)

    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.material3)
    implementation(libs.compose.ui.tooling.preview)
    debugImplementation(libs.compose.ui.tooling)
}
