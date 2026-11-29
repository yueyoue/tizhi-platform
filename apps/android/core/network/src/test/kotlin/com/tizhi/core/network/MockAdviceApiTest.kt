package com.tizhi.core.network

import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MockAdviceApiTest {

    @Test
    fun `library has four partitions in fixed order`() = runTest {
        val library = MockAdviceApi().current()
        assertEquals(MockAdviceApi.VERSION, library.version)
        assertEquals(
            AdviceLibrary.PARTITION_ORDER,
            library.partitions.map { it.partition },
        )
        assertEquals(
            listOf("饮食建议", "起居建议", "运动建议", "情志建议"),
            library.partitions.map { it.label },
        )
    }

    @Test
    fun `every partition has entries and diet entries carry foods`() = runTest {
        val library = MockAdviceApi().current(dimension = "qixu")
        assertTrue(library.partitions.all { it.entries.isNotEmpty() })
        val entriesComplete = library.partitions.all { partition ->
            partition.entries.all { it.title.isNotBlank() && it.body.isNotBlank() }
        }
        assertTrue(entriesComplete)

        val diet = library.partitions.first { it.partition == "diet" }
        assertTrue(diet.entries.all { it.foods.isNotEmpty() })
        val nonDiet = library.partitions.filter { it.partition != "diet" }
        assertTrue(nonDiet.all { partition -> partition.entries.all { it.foods.isEmpty() } })
    }

    @Test
    fun `food whitelist has twelve unique items`() = runTest {
        val foods = MockAdviceApi().foods()
        assertEquals(12, foods.size)
        assertEquals(12, foods.map { it.code }.distinct().size)
        assertTrue(foods.all { it.name.isNotBlank() })
        assertTrue(foods.any { it.name == "山药" })
    }

    @Test
    fun `entry codes are unique across the library`() = runTest {
        val library = MockAdviceApi().current()
        val codes = library.partitions.flatMap { partition -> partition.entries.map { it.entryCode } }
        assertEquals(codes.size, codes.distinct().size)
    }
}
