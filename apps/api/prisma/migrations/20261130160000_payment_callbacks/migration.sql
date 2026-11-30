-- T3.6 支付回调与对账（S2：验签 + 幂等 + 日对账）
-- 回调日志只追加：UPDATE 由触发器禁止；DELETE 留给测试清理与保留期清理

-- CreateEnum
CREATE TYPE "PaymentCallbackSource" AS ENUM ('wechat', 'mock');

-- CreateEnum
CREATE TYPE "PaymentCallbackResult" AS ENUM ('applied', 'duplicate', 'rejected', 'error');

-- CreateTable
CREATE TABLE "payment_callback_logs" (
    "id" TEXT NOT NULL,
    "source" "PaymentCallbackSource" NOT NULL,
    "payment_no" TEXT,
    "provider_trade_no" TEXT,
    "raw_body" TEXT NOT NULL,
    "signature_verified" BOOLEAN NOT NULL DEFAULT false,
    "result" "PaymentCallbackResult" NOT NULL,
    "reason" TEXT,
    "amount_cents" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_callback_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "payment_callback_logs_payment_no_idx" ON "payment_callback_logs"("payment_no");

-- CreateIndex
CREATE INDEX "payment_callback_logs_result_created_at_idx" ON "payment_callback_logs"("result", "created_at");

-- 回调日志只追加（UPDATE 不可改），DELETE 保留给清理任务
CREATE OR REPLACE FUNCTION payment_callback_logs_no_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'payment_callback_logs is append-only: UPDATE is not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER payment_callback_logs_no_update
  BEFORE UPDATE ON "payment_callback_logs"
  FOR EACH ROW EXECUTE FUNCTION payment_callback_logs_no_update();