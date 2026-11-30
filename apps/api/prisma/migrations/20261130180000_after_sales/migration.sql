-- T3.8 售后与退款（需求 §4.3.4 七天无理由/部分退；S1 退款金额服务端计算）
-- 订单状态追加 refunding / refunded；售后单记录申请状态与申请前订单状态（拒绝/部分退后回退）

-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'refunding';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'refunded';

-- CreateEnum
CREATE TYPE "AfterSaleType" AS ENUM ('refund_only', 'return_refund');

-- CreateEnum
CREATE TYPE "AfterSaleStatus" AS ENUM ('applied', 'approved', 'refunding', 'refunded', 'rejected');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN "refunded_amount_cents" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN "refunded_quantity" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "after_sales" (
    "id" TEXT NOT NULL,
    "after_sale_no" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "AfterSaleType" NOT NULL,
    "status" "AfterSaleStatus" NOT NULL DEFAULT 'applied',
    "reason" TEXT NOT NULL,
    "description" TEXT,
    "amount_cents" INTEGER NOT NULL,
    "items" JSONB NOT NULL,
    "from_status" "OrderStatus" NOT NULL,
    "reject_reason" TEXT,
    "fail_reason" TEXT,
    "applied_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMP(3),
    "reviewed_by" TEXT,
    "refunded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "after_sales_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "after_sales_after_sale_no_key" ON "after_sales"("after_sale_no");

-- CreateIndex
CREATE INDEX "after_sales_order_id_status_idx" ON "after_sales"("order_id", "status");

-- CreateIndex
CREATE INDEX "after_sales_user_id_created_at_idx" ON "after_sales"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "after_sales" ADD CONSTRAINT "after_sales_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;