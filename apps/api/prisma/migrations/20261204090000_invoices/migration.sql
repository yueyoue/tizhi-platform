-- T3.9 电子发票（需求 §4.3.4：平台开具电子发票，下单时可申请）
-- 一单一票（order_id 唯一 = 重复申请幂等）；金额服务端按订单实付减退款计算（S1）

-- CreateEnum
CREATE TYPE "InvoiceTitleType" AS ENUM ('personal', 'company');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('applied', 'issuing', 'issued', 'failed', 'cancelled');

-- CreateTable
CREATE TABLE "invoices" (
    "id" TEXT NOT NULL,
    "invoice_no" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title_type" "InvoiceTitleType" NOT NULL,
    "title" TEXT NOT NULL,
    "tax_no" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "amount_cents" INTEGER NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'applied',
    "provider" TEXT NOT NULL DEFAULT 'mock',
    "provider_invoice_no" TEXT,
    "download_url" TEXT,
    "fail_reason" TEXT,
    "applied_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issued_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invoices_invoice_no_key" ON "invoices"("invoice_no");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_order_id_key" ON "invoices"("order_id");

-- CreateIndex
CREATE INDEX "invoices_user_id_created_at_idx" ON "invoices"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "invoices_status_created_at_idx" ON "invoices"("status", "created_at");

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
