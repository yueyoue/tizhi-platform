-- CreateTable（T1.1 验证码登录：验证码落库 + 发送记录（频控/单日上限依据））
CREATE TABLE "sms_codes" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sms_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sms_send_records" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sms_send_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sms_codes_phone_createdAt_idx" ON "sms_codes"("phone", "createdAt");

-- CreateIndex
CREATE INDEX "sms_send_records_phone_sent_at_idx" ON "sms_send_records"("phone", "sent_at");
