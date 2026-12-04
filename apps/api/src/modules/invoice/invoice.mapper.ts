import type { Invoice } from '@prisma/client';

import { InvoiceDto } from './dto/invoice.dto';

export function toInvoiceDto(invoice: Invoice): InvoiceDto {
  return {
    id: invoice.id,
    invoiceNo: invoice.invoiceNo,
    orderId: invoice.orderId,
    titleType: invoice.titleType,
    title: invoice.title,
    taxNo: invoice.taxNo,
    email: invoice.email,
    phone: invoice.phone,
    amountCents: invoice.amountCents,
    status: invoice.status,
    provider: invoice.provider,
    providerInvoiceNo: invoice.providerInvoiceNo,
    downloadUrl: invoice.downloadUrl,
    failReason: invoice.failReason,
    appliedAt: invoice.appliedAt.toISOString(),
    issuedAt: invoice.issuedAt ? invoice.issuedAt.toISOString() : null,
  };
}
