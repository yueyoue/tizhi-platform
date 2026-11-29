-- T2.6 报告渲染与快照（模板版本 + 快照追加写；快照禁止 UPDATE，注销清理允许 DELETE）

-- CreateEnum
CREATE TYPE "ReportTemplateStatus" AS ENUM ('draft', 'published');

-- CreateTable
CREATE TABLE "report_templates" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL DEFAULT 'default',
    "version" TEXT NOT NULL,
    "status" "ReportTemplateStatus" NOT NULL DEFAULT 'draft',
    "layout" JSONB NOT NULL,
    "checksum" TEXT NOT NULL,
    "note" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_snapshots" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "assessment_session_id" TEXT NOT NULL,
    "scale_version" TEXT NOT NULL,
    "mapping_version" TEXT NOT NULL,
    "advice_version" TEXT NOT NULL,
    "template_version" TEXT NOT NULL,
    "ai_model_version" TEXT,
    "prompt_version" TEXT,
    "conclusion" JSONB NOT NULL,
    "html" TEXT NOT NULL,
    "storage_key" TEXT,
    "generated_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_templates_code_version_key" ON "report_templates"("code", "version");

-- CreateIndex
CREATE INDEX "report_templates_code_status_idx" ON "report_templates"("code", "status");

-- CreateIndex
CREATE UNIQUE INDEX "report_snapshots_assessment_session_id_template_version_key" ON "report_snapshots"("assessment_session_id", "template_version");

-- CreateIndex
CREATE INDEX "report_snapshots_user_id_generated_at_idx" ON "report_snapshots"("user_id", "generated_at");

-- AddForeignKey
ALTER TABLE "report_snapshots" ADD CONSTRAINT "report_snapshots_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 快照禁止 UPDATE（模板/模型升级不得改写历史报告，A6）；DELETE 保留给账号注销清理（§6.3）
CREATE OR REPLACE FUNCTION report_snapshots_no_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'report_snapshots is append-only: UPDATE is not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER report_snapshots_no_update
  BEFORE UPDATE ON "report_snapshots"
  FOR EACH ROW EXECUTE FUNCTION report_snapshots_no_update();