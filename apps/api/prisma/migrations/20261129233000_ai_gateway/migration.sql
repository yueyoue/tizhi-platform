-- T2.7 AI 网关：提示词版本 + 调用留痕（只追加）+ 结果缓存

-- CreateEnum
CREATE TYPE "AiPromptStatus" AS ENUM ('draft', 'published');

-- CreateEnum
CREATE TYPE "AiInvocationStatus" AS ENUM ('success', 'rejected', 'timeout', 'error');

-- CreateTable
CREATE TABLE "ai_prompt_versions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL DEFAULT 'default',
    "version" TEXT NOT NULL,
    "status" "AiPromptStatus" NOT NULL DEFAULT 'draft',
    "system_prompt" TEXT NOT NULL,
    "user_template" TEXT NOT NULL,
    "output_schema" TEXT NOT NULL DEFAULT 'v1',
    "checksum" TEXT NOT NULL,
    "note" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_prompt_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_invocations" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "assessment_session_id" TEXT,
    "report_snapshot_id" TEXT,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "model_version" TEXT NOT NULL,
    "prompt_version" TEXT NOT NULL,
    "cache_hit" BOOLEAN NOT NULL DEFAULT false,
    "status" "AiInvocationStatus" NOT NULL,
    "reason_code" TEXT,
    "latency_ms" INTEGER NOT NULL,
    "input_digest" TEXT NOT NULL,
    "request_summary" JSONB NOT NULL,
    "response_raw" TEXT,
    "validation_errors" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_invocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_cache_entries" (
    "id" TEXT NOT NULL,
    "cache_key" TEXT NOT NULL,
    "prompt_version" TEXT NOT NULL,
    "model_version" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "hits" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_cache_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ai_prompt_versions_code_version_key" ON "ai_prompt_versions"("code", "version");

-- CreateIndex
CREATE INDEX "ai_prompt_versions_code_status_idx" ON "ai_prompt_versions"("code", "status");

-- CreateIndex
CREATE INDEX "ai_invocations_user_id_created_at_idx" ON "ai_invocations"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "ai_invocations_status_created_at_idx" ON "ai_invocations"("status", "created_at");

-- CreateIndex
CREATE INDEX "ai_invocations_prompt_version_idx" ON "ai_invocations"("prompt_version");

-- CreateIndex
CREATE UNIQUE INDEX "ai_cache_entries_cache_key_key" ON "ai_cache_entries"("cache_key");

-- CreateIndex
CREATE INDEX "ai_cache_entries_expires_at_idx" ON "ai_cache_entries"("expires_at");

-- 留痕只追加（§8.1 全量留痕不可篡改）；DELETE 留给保留期清理与账号注销清理
CREATE OR REPLACE FUNCTION ai_invocations_no_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'ai_invocations is append-only: UPDATE is not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ai_invocations_no_update
  BEFORE UPDATE ON "ai_invocations"
  FOR EACH ROW EXECUTE FUNCTION ai_invocations_no_update();