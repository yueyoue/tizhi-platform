package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class QualificationsJsonTest {
    @Test
    fun `parse qualifications keeps five entries and standard`() {
        val qualifications = QualificationsJson.parse(
            """
            {"docs":[
             {"key":"business_license","title":"营业执照","number":"示例-9133","image":"mock://business-license","note":"经营范围含食品销售"},
             {"key":"food_business_license","title":"食品经营许可证","number":"示例-JY1","image":"mock://food-business-license","note":"含网络经营"},
             {"key":"icp_filing","title":"ICP 备案号","number":"示例-浙ICP备1号","image":"mock://icp-filing","note":"已备案"},
             {"key":"app_filing","title":"APP 备案号","number":"示例-浙ICP备1号-1A","image":"mock://app-filing","note":"先备案后上架"}],
             "modelRegistration":{"modelName":"演示大模型（示例）","filingNo":"示例-备案号",
             "registrationNo":"示例-登记号","note":"已登记"},
             "standard":"GB/T 46939—2025《中医体质分类与判定》",
             "disclaimer":"演示数据：证照与备案信息为占位，正式版以真实证照替换"}
            """.trimIndent(),
        )

        assertEquals(4, qualifications.docs.size)
        assertEquals(
            listOf("business_license", "food_business_license", "icp_filing", "app_filing"),
            qualifications.docs.map { it.key },
        )
        assertEquals("营业执照", qualifications.docs.first().title)
        assertTrue(qualifications.docs.first().image.startsWith("mock://"))
        assertEquals("示例-备案号", qualifications.modelRegistration.filingNo)
        assertEquals("示例-登记号", qualifications.modelRegistration.registrationNo)
        assertTrue(qualifications.standard.contains("GB/T 46939—2025"))
        assertTrue(qualifications.disclaimer.contains("演示"))
    }

    @Test
    fun `qualifications path is versioned`() {
        assertEquals("/v1/site/qualifications", QualificationsQuery.path)
    }
}
