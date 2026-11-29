-- T1.3 协议与同意（协议版本管理 + 同意留痕 + 健康数据单独同意）

-- CreateEnum
CREATE TYPE "AgreementCode" AS ENUM ('privacy_policy', 'user_agreement', 'health_data');

-- CreateTable
CREATE TABLE "agreement_versions" (
    "id" TEXT NOT NULL,
    "code" "AgreementCode" NOT NULL,
    "version" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "requires_separate_consent" BOOLEAN NOT NULL,
    "effective_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agreement_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_records" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "code" "AgreementCode" NOT NULL,
    "version" TEXT NOT NULL,
    "granted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),
    "client" TEXT,
    "ip" TEXT,
    "user_agent" TEXT,

    CONSTRAINT "consent_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agreement_versions_code_version_key" ON "agreement_versions"("code", "version");

-- CreateIndex
CREATE INDEX "agreement_versions_code_effective_at_idx" ON "agreement_versions"("code", "effective_at");

-- CreateIndex
CREATE INDEX "consent_records_user_id_code_idx" ON "consent_records"("user_id", "code");

-- AddForeignKey
ALTER TABLE "consent_records" ADD CONSTRAINT "consent_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;