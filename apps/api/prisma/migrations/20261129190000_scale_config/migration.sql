-- T2.1 量表配置（版本 + 27 题结构 + 5 级选项；后台只读，无写路由）

-- CreateEnum
CREATE TYPE "ConstitutionDimension" AS ENUM ('pinghe', 'qixu', 'yangxu', 'yinxu', 'tanshi', 'shire', 'xueyu', 'qiyu', 'tebing');

-- CreateEnum
CREATE TYPE "ScaleStatus" AS ENUM ('draft', 'published');

-- CreateTable
CREATE TABLE "scale_versions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "status" "ScaleStatus" NOT NULL DEFAULT 'draft',
    "placeholder" BOOLEAN NOT NULL DEFAULT false,
    "checksum" TEXT NOT NULL,
    "question_count" INTEGER NOT NULL,
    "note" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scale_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scale_questions" (
    "id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "dimension" "ConstitutionDimension" NOT NULL,
    "reverse" BOOLEAN NOT NULL DEFAULT false,
    "stem" TEXT NOT NULL,

    CONSTRAINT "scale_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scale_options" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "scale_options_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "scale_versions_code_version_key" ON "scale_versions"("code", "version");

-- CreateIndex
CREATE INDEX "scale_versions_code_status_idx" ON "scale_versions"("code", "status");

-- CreateIndex
CREATE UNIQUE INDEX "scale_questions_version_id_seq_key" ON "scale_questions"("version_id", "seq");

-- CreateIndex
CREATE INDEX "scale_questions_version_id_dimension_idx" ON "scale_questions"("version_id", "dimension");

-- CreateIndex
CREATE UNIQUE INDEX "scale_options_question_id_value_key" ON "scale_options"("question_id", "value");

-- AddForeignKey
ALTER TABLE "scale_questions" ADD CONSTRAINT "scale_questions_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "scale_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scale_options" ADD CONSTRAINT "scale_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "scale_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;