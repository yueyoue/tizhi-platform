-- T2.8 合规引擎：命中记录（只追加，不存原文）

-- CreateEnum
CREATE TYPE "ComplianceScene" AS ENUM ('product_title', 'product_selling_point', 'product_detail', 'product_tag', 'review_reply', 'cs_reply', 'content', 'advice', 'report', 'ai_output');

-- CreateTable
CREATE TABLE "compliance_hit_logs" (
    "id" TEXT NOT NULL,
    "scene" "ComplianceScene" NOT NULL,
    "rule_id" TEXT NOT NULL,
    "rule_name" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "text_digest" TEXT NOT NULL,
    "text_length" INTEGER NOT NULL,
    "rule_set_version" TEXT NOT NULL,
    "rule_set_fingerprint" TEXT NOT NULL,
    "subject_type" TEXT,
    "subject_id" TEXT,
    "actor_id" TEXT,
    "client_type" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compliance_hit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "compliance_hit_logs_scene_created_at_idx" ON "compliance_hit_logs"("scene", "created_at");

-- CreateIndex
CREATE INDEX "compliance_hit_logs_rule_id_created_at_idx" ON "compliance_hit_logs"("rule_id", "created_at");

-- CreateIndex
CREATE INDEX "compliance_hit_logs_subject_id_created_at_idx" ON "compliance_hit_logs"("subject_id", "created_at");

-- CreateIndex
CREATE INDEX "compliance_hit_logs_created_at_idx" ON "compliance_hit_logs"("created_at");

-- 命中记录只追加（§5.1 留痕不可篡改）；DELETE 留给保留期清理与账号注销清理
CREATE OR REPLACE FUNCTION compliance_hit_logs_no_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'compliance_hit_logs is append-only: UPDATE is not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER compliance_hit_logs_no_update
  BEFORE UPDATE ON "compliance_hit_logs"
  FOR EACH ROW EXECUTE FUNCTION compliance_hit_logs_no_update();