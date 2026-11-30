package com.tizhi.core.network

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class LogisticsJsonTest {
    @Test
    fun `parse logistics keeps shipment and events`() {
        val logistics = LogisticsJson.parse(
            """
            {"shipment":{"id":"sh1","shipmentNo":"SH20261130001","orderId":"o1","carrier":"SF",
             "carrierName":"顺丰速运","trackingNo":"SF123456789","status":"in_transit",
             "shippedAt":"2026-11-30T10:00:00.000Z","deliveredAt":null},
             "status":"in_transit",
             "events":[{"at":"2026-11-30T10:00:00.000Z","description":"已揽收","location":"杭州"},
                       {"at":"2026-11-30T12:00:00.000Z","description":"运输中","location":null}]}
            """.trimIndent(),
        )

        assertEquals("SF", logistics.shipment.carrier)
        assertEquals("顺丰速运", logistics.shipment.carrierName)
        assertEquals("SF123456789", logistics.shipment.trackingNo)
        assertEquals("in_transit", logistics.status)
        assertEquals(2, logistics.events.size)
        assertEquals("已揽收", logistics.events.first().description)
        assertEquals("杭州", logistics.events.first().location)
        assertNull(logistics.events[1].location)
    }

    @Test
    fun `parse logistics falls back to shipment status`() {
        val logistics = LogisticsJson.parse(
            """{"shipment":{"id":"sh1","shipmentNo":"SH1","carrier":"SF","trackingNo":"SF123456",
            "status":"shipped","shippedAt":"2026-11-30T10:00:00.000Z"},"events":[]}""",
        )

        assertEquals("shipped", logistics.status)
        assertEquals(0, logistics.events.size)
        assertNull(logistics.shipment.carrierName)
    }

    @Test
    fun `logistics path encodes order id`() {
        assertEquals("/v1/orders/o1/logistics", LogisticsQuery.logistics("o1"))
    }
}
