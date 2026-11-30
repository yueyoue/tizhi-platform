import type { Shipment } from '@prisma/client';

import { ShipmentDto } from './dto/shipment.dto';

export function toShipmentDto(shipment: Shipment): ShipmentDto {
  return {
    id: shipment.id,
    shipmentNo: shipment.shipmentNo,
    orderId: shipment.orderId,
    carrier: shipment.carrier,
    carrierName: shipment.carrierName,
    trackingNo: shipment.trackingNo,
    status: shipment.status,
    shippedAt: shipment.shippedAt.toISOString(),
    deliveredAt: shipment.deliveredAt ? shipment.deliveredAt.toISOString() : null,
  };
}
