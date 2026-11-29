package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AdviceContentGuardTest {

    @Test
    fun `mock library passes the guard`() {
        assertTrue(AdviceContentGuard.violations(MockAdviceApi.library()).isEmpty())
    }

    @Test
    fun `allowed advice wording passes`() {
        val allowed = listOf(
            "可适量选择山药、莲子等常见食材",
            "建议 23 点前入睡，保持规律作息",
            "八段锦动作舒缓，适合日常练习",
            "可尝试深呼吸练习，帮助放松",
            "快走以微微出汗为宜，每周可安排数次",
        )
        assertTrue(AdviceContentGuard.violations(allowed).isEmpty())
    }

    @Test
    fun `links and platforms are flagged`() {
        assertFalse(AdviceContentGuard.violations(listOf("详情见 https://example.com")).isEmpty())
        assertFalse(AdviceContentGuard.violations(listOf("加微信咨询")).isEmpty())
        assertFalse(AdviceContentGuard.violations(listOf("去淘宝搜同款")).isEmpty())
    }

    @Test
    fun `price and trade wording are flagged`() {
        assertFalse(AdviceContentGuard.violations(listOf("限时 ¥39 包邮")).isEmpty())
        assertFalse(AdviceContentGuard.violations(listOf("点击购买")).isEmpty())
    }

    @Test
    fun `brand and shop wording are flagged`() {
        assertFalse(AdviceContentGuard.violations(listOf("建议服用某某品牌茯苓粉")).isEmpty())
        assertFalse(AdviceContentGuard.violations(listOf("本店为官方旗舰店")).isEmpty())
    }

    @Test
    fun `dosage is flagged but frequency is not`() {
        assertFalse(AdviceContentGuard.violations(listOf("每日 15g 茯苓煮水")).isEmpty())
        assertTrue(AdviceContentGuard.violations(listOf("每日散步 30 分钟")).isEmpty())
    }

    @Test
    fun `texts of library cover labels titles bodies and foods`() {
        val texts = AdviceContentGuard.textsOf(MockAdviceApi.library())
        assertTrue(texts.contains("饮食建议"))
        assertTrue(texts.contains("赤小豆薏苡仁粥"))
        assertTrue(texts.contains("山药"))
        assertTrue(texts.size > 20)
    }

    @Test
    fun `library with forbidden entry returns that text`() {
        val dirty = AdviceLibrary(
            version = "bad",
            partitions = listOf(
                AdvicePartition(
                    partition = "diet",
                    label = "饮食建议",
                    entries = listOf(
                        AdviceEntry(
                            entryCode = "bad_01",
                            title = "每日 15g 茯苓",
                            body = "详情见 https://example.com",
                        ),
                    ),
                ),
            ),
        )
        val violations = AdviceContentGuard.violations(dirty)
        assertEquals(2, violations.size)
    }
}
