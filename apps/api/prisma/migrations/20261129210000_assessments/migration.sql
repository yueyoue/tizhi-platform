-- T2.4 评测会话（健康数据首次落库；提交后结果冻结）

-- CreateEnum
CREATE TYPE "AssessmentStatus" AS ENUM ('in_progress', 'submitted');

-- CreateTable
CREATE TABLE "assessment_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "status" "AssessmentStatus" NOT NULL DEFAULT 'in_progress',
    "answers" JSONB NOT NULL DEFAULT '{}',
    "result" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),

    CONSTRAINT "assessment_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "assessment_sessions_user_id_status_idx" ON "assessment_sessions"("user_id", "status");

-- CreateIndex
CREATE INDEX "assessment_sessions_version_id_idx" ON "assessment_sessions"("version_id");

-- AddForeignKey
ALTER TABLE "assessment_sessions" ADD CONSTRAINT "assessment_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_sessions" ADD CONSTRAINT "assessment_sessions_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "scale_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;