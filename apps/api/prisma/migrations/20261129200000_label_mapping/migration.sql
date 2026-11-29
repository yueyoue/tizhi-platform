-- T2.3 标签映射配置（题→维度→部位→标签短语；部位枚举 + 短语引用封闭库）

-- CreateEnum
CREATE TYPE "BodyPart" AS ENUM ('full_body', 'limbs', 'abdomen', 'hands_feet', 'mouth', 'chest', 'face', 'skin', 'lower_abdomen', 'nose', 'emotion');

-- CreateTable
CREATE TABLE "label_phrases" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "label_phrases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_label_mappings" (
    "id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "question_seq" INTEGER NOT NULL,
    "dimension" "ConstitutionDimension" NOT NULL,
    "body_part" "BodyPart" NOT NULL,
    "phrase_code" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "question_label_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "label_phrases_code_key" ON "label_phrases"("code");

-- CreateIndex
CREATE UNIQUE INDEX "question_label_mappings_version_id_question_seq_key" ON "question_label_mappings"("version_id", "question_seq");

-- CreateIndex
CREATE INDEX "question_label_mappings_version_id_body_part_idx" ON "question_label_mappings"("version_id", "body_part");

-- AddForeignKey
ALTER TABLE "question_label_mappings" ADD CONSTRAINT "question_label_mappings_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "scale_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;