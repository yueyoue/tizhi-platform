-- T3.13 供货商域（需求 §5.2：只供货、无店铺、无客户、不接触消费者个人信息）
-- 四张表均不含消费者 user_id / 收货地址字段（S7）

-- CreateEnum
CREATE TYPE "SupplierStatus" AS ENUM ('active', 'disabled');
CREATE TYPE "SupplyProductStatus" AS ENUM ('draft', 'submitted', 'approved', 'rejected');
CREATE TYPE "SupplyOrderStatus" AS ENUM ('created', 'shipped', 'completed', 'cancelled');
CREATE TYPE "SettlementStatus" AS ENUM ('confirmed', 'paid');

-- CreateTable
CREATE TABLE "suppliers" (
    "id" TEXT NOT NULL,
    "supplier_no" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "contact_name" TEXT,
    "contact_phone" TEXT,
    "status" "SupplierStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supply_products" (
    "id" TEXT NOT NULL,
    "supplier_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "supply_price_cents" INTEGER NOT NULL,
    "available_stock" INTEGER NOT NULL,
    "status" "SupplyProductStatus" NOT NULL DEFAULT 'submitted',
    "reject_reason" TEXT,
    "qualification_keys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "supply_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supply_orders" (
    "id" TEXT NOT NULL,
    "supply_order_no" TEXT NOT NULL,
    "supplier_id" TEXT NOT NULL,
    "supply_product_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "product_title" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "supply_price_cents" INTEGER NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "status" "SupplyOrderStatus" NOT NULL DEFAULT 'created',
    "carrier" TEXT,
    "tracking_no" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "shipped_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "supply_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settlements" (
    "id" TEXT NOT NULL,
    "statement_no" TEXT NOT NULL,
    "supplier_id" TEXT NOT NULL,
    "period_start" TIMESTAMP(3) NOT NULL,
    "period_end" TIMESTAMP(3) NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "deduction_cents" INTEGER NOT NULL DEFAULT 0,
    "invoice_no" TEXT,
    "status" "SettlementStatus" NOT NULL DEFAULT 'confirmed',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "settlements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_supplier_no_key" ON "suppliers"("supplier_no");
CREATE UNIQUE INDEX "suppliers_user_id_key" ON "suppliers"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "supply_products_supplier_id_product_id_key" ON "supply_products"("supplier_id", "product_id");
CREATE INDEX "supply_products_status_created_at_idx" ON "supply_products"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "supply_orders_supply_order_no_key" ON "supply_orders"("supply_order_no");
CREATE INDEX "supply_orders_supplier_id_created_at_idx" ON "supply_orders"("supplier_id", "created_at");
CREATE INDEX "supply_orders_status_created_at_idx" ON "supply_orders"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "settlements_statement_no_key" ON "settlements"("statement_no");
CREATE UNIQUE INDEX "settlements_supplier_id_period_start_period_end_key" ON "settlements"("supplier_id", "period_start", "period_end");
CREATE INDEX "settlements_supplier_id_created_at_idx" ON "settlements"("supplier_id", "created_at");

-- AddForeignKey
ALTER TABLE "supply_products" ADD CONSTRAINT "supply_products_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "supply_orders" ADD CONSTRAINT "supply_orders_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
