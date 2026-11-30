-- T3.5 支付适配层（需求 §4.3.1 支付；S1 金额取自订单 / S8 密钥只经环境注入）
-- 同一订单允许多次支付尝试（失败后可重新发起），成功一次推进订单已支付

-- CreateEnum
CREATE TYPE "PaymentChannel" AS ENUM ('wechat', 'alipay', 'mock');

-- CreateEnum
CREATE TYPE "PaymentTradeType" AS ENUM ('APP', 'JSAPI');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('pending', 'succeeded', 'failed', 'closed');

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "payment_no" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "channel" "PaymentChannel" NOT NULL,
    "trade_type" "PaymentTradeType" NOT NULL DEFAULT 'APP',
    "open_id" TEXT,
    "amount_cents" INTEGER NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'pending',
    "provider_trade_no" TEXT,
    "pay_params" JSONB,
    "fail_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "paid_at" TIMESTAMP(3),
    "closed_at" TIMESTAMP(3),

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payments_payment_no_key" ON "payments"("payment_no");

-- CreateIndex
CREATE INDEX "payments_order_id_status_idx" ON "payments"("order_id", "status");

-- CreateIndex
CREATE INDEX "payments_user_id_created_at_idx" ON "payments"("user_id", "created_at");