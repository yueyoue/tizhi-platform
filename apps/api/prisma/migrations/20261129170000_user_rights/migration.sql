-- T1.4 用户权利（账号注销申请 + 冷却期；自助导出不落表）

-- CreateEnum
CREATE TYPE "DeletionRequestStatus" AS ENUM ('pending', 'cancelled', 'completed');

-- CreateTable
CREATE TABLE "deletion_requests" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" "DeletionRequestStatus" NOT NULL DEFAULT 'pending',
    "reason" TEXT,
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cooling_off_until" TIMESTAMP(3) NOT NULL,
    "cancelled_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "deletion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "deletion_requests_user_id_status_idx" ON "deletion_requests"("user_id", "status");

-- CreateIndex
CREATE INDEX "deletion_requests_status_cooling_off_until_idx" ON "deletion_requests"("status", "cooling_off_until");

-- AddForeignKey
ALTER TABLE "deletion_requests" ADD CONSTRAINT "deletion_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;