package com.tizhi.app

import com.tizhi.core.common.PrivacyPolicyVersion
import com.tizhi.core.network.PrivacyCollectedItem
import com.tizhi.core.network.PrivacyPolicy
import com.tizhi.core.network.PrivacyRight
import com.tizhi.core.network.PrivacySdk
import com.tizhi.core.network.PrivacySection

/**
 * 首启同意前的本地政策快照（A9）：同步自服务端 `PrivacyPolicyService` 的 1.0.0 版本。
 *
 * 为什么不直接请求 `/v1/site/privacy-policy`：首启同意前抓包必须无任何网络请求，
 * 因此弹窗展示这份随包快照；用户同意后再以服务端公开接口为权威来源（我的/关于页入口）。
 * 政策升版时必须同时更新服务端常量、本快照与 `PrivacyPolicyVersion.CURRENT`。
 */
object LocalPrivacyPolicy {
    const val SDK_STATEMENT: String =
        "一期未接入任何第三方统计、广告、推送、人脸/舌象识别 SDK；下表为随包运行库与平台网络栈，均不向第三方上报数据。新增第三方 SDK 前须先更新本清单并取得同意。"

    val DISCLAIMER: String =
        "演示版：政策文案与联系方式为占位，正式发布前须经法务审核并替换真实运营主体、联系方式与保存期限。本地快照版本 ${PrivacyPolicyVersion.CURRENT}，同意后以服务端公开接口为准。"

    fun policy(): PrivacyPolicy = PrivacyPolicy(
        version = PrivacyPolicyVersion.CURRENT,
        effectiveAt = "2026-11-29T00:00:00.000Z",
        title = "隐私政策",
        intro = "本应用仅收集实现体质测评、报告生成与订单履约所必需的信息。健康数据属敏感个人信息，处理前需单独同意；我们不以评估名义采集人脸、舌象照片或病史。",
        sections = listOf(
            PrivacySection(
                heading = "我们如何收集与使用信息",
                body = "仅收集实现功能所必需的信息：账号标识用于识别用户，设备标识与令牌用于维持会话，限选式体质作答用于判定与报告，收货信息用于订单履约，同意记录用于合规留痕。",
            ),
            PrivacySection(
                heading = "采集边界",
                body = "不采集身份证号、人脸、舌象照片、精确位置、通讯录；不采集主诉、病程、用药史、检查数值。评测输入为限选词库，无自由文本症状输入。",
            ),
            PrivacySection(
                heading = "健康数据的单独同意",
                body = "体质作答、评测结果与打卡记录属医疗健康类敏感个人信息，须通过独立弹窗单独同意，不与隐私政策打包勾选；可随时撤回，撤回后评测与报告接口不再放行。",
            ),
            PrivacySection(
                heading = "信息存储与安全",
                body = "演示版令牌与随机设备标识保存在本机应用私有目录；服务端按最小必要保存业务数据。正式版上线前完成健康数据字段加密存储、独立密钥管理与审计日志。",
            ),
            PrivacySection(
                heading = "第三方 SDK 清单",
                body = "${SDK_STATEMENT}完整清单见下方表格。",
            ),
            PrivacySection(
                heading = "政策更新",
                body = "协议只增不改：文案变更即升版，历史版本留存；生效版本更新后需重新确认，旧版本同意不再作为处理依据。",
            ),
        ),
        collectedItems = listOf(
            PrivacyCollectedItem(
                category = "账号标识",
                fields = "手机号（演示账号固定号码）、用户 ID",
                purpose = "演示登录与账号识别",
                necessity = "功能必需",
                retention = "账号存续期间保存；注销后按法规保留必要审计记录",
            ),
            PrivacyCollectedItem(
                category = "设备与会话",
                fields = "本地随机 UUID 设备标识、访问令牌、刷新令牌",
                purpose = "登录幂等与会话维持，不用于广告画像",
                necessity = "功能必需",
                retention = "保存在本机应用私有目录，至用户登出或卸载应用",
            ),
            PrivacyCollectedItem(
                category = "健康与评测",
                fields = "限选式体质条目作答、评测结果、打卡记录",
                purpose = "体质判定、报告生成与复测提醒",
                necessity = "敏感个人信息，需单独同意",
                retention = "用户删除记录或撤回同意后停止处理，并按备份周期清理",
            ),
            PrivacyCollectedItem(
                category = "交易履约",
                fields = "收货人、收货地址、联系方式、订单与支付流水号",
                purpose = "订单履约、售后与发票开具",
                necessity = "交易必需，不与广告系统打通",
                retention = "交易完成后按财务与电商法规要求保存",
            ),
            PrivacyCollectedItem(
                category = "同意与审计",
                fields = "协议版本、同意时间、客户端类型、IP、User-Agent",
                purpose = "同意留痕与合规审计",
                necessity = "法定义务",
                retention = "同意记录保留，用于证明已取得有效同意",
            ),
        ),
        sdkStatement = SDK_STATEMENT,
        sdks = listOf(
            PrivacySdk(
                name = "HttpURLConnection（Android 平台网络栈）",
                provider = "Google / AOSP",
                purpose = "请求本应用自有 API",
                fields = "仅传输接口所需字段，网络栈本身不采集",
                note = "首启同意确认前不发起采集请求（本弹窗即拦截点）",
            ),
            PrivacySdk(
                name = "Jetpack Compose / Navigation / Core KTX",
                provider = "Google",
                purpose = "界面渲染与页面导航",
                fields = "不采集",
                note = "本地运行库，不向第三方上报",
            ),
            PrivacySdk(
                name = "Kotlin 协程 / kotlinx.serialization",
                provider = "JetBrains",
                purpose = "异步任务与 JSON 解析",
                fields = "不采集",
                note = "本地运行库，不向第三方上报",
            ),
            PrivacySdk(
                name = "第三方统计 / 广告 / 推送 / 生物识别 SDK",
                provider = "未接入",
                purpose = "一期不接入，避免同意前采集与无关权限",
                fields = "无",
                note = "正式版新增前须先更新本清单并重新取得同意",
            ),
        ),
        rights = listOf(
            PrivacyRight("查阅与复制", "可在应用内查阅个人资料与已同意的协议版本，并申请复制。"),
            PrivacyRight("更正与补充", "发现个人信息不准确或不完整时，可请求更正与补充。"),
            PrivacyRight("删除", "可删除单次评测记录；符合法定情形时可请求删除其他个人信息。"),
            PrivacyRight(
                "撤回同意",
                "可撤回健康数据单独同意，撤回后评测与报告接口不再放行（不影响撤回前处理的效力）。",
            ),
            PrivacyRight("注销账号", "可申请注销账号；注销后按法规保留必要审计与交易记录。"),
            PrivacyRight("投诉与反馈", "可通过下方联系方式反馈个人信息相关问题，正式版在应用内提供自助入口。"),
        ),
        contact = "反馈邮箱：privacy@example.com（演示占位）；正式版替换为运营主体联系方式。",
        disclaimer = DISCLAIMER,
    )
}
