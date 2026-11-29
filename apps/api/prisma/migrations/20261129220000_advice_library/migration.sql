-- T2.5 建议条目库（四分区 + 食材白名单 + 版本化）

-- CreateEnum
CREATE TYPE "AdvicePartition" AS ENUM ('diet', 'routine', 'exercise', 'emotion');

-- CreateEnum
CREATE TYPE "AdviceStatus" AS ENUM ('draft', 'published');

-- CreateTable
CREATE TABLE "food_items" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "catalog" TEXT NOT NULL DEFAULT 'food_medicine_catalog',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "food_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "advice_versions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL DEFAULT 'default',
    "version" TEXT NOT NULL,
    "status" "AdviceStatus" NOT NULL DEFAULT 'draft',
    "checksum" TEXT NOT NULL,
    "note" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "advice_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "advice_entries" (
    "id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "entry_code" TEXT NOT NULL,
    "partition" "AdvicePartition" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "food_codes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "suitable_dimensions" "ConstitutionDimension"[] NOT NULL DEFAULT ARRAY[]::"ConstitutionDimension"[],
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "advice_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "food_items_code_key" ON "food_items"("code");

-- CreateIndex
CREATE UNIQUE INDEX "advice_versions_code_version_key" ON "advice_versions"("code", "version");

-- CreateIndex
CREATE INDEX "advice_versions_code_status_idx" ON "advice_versions"("code", "status");

-- CreateIndex
CREATE UNIQUE INDEX "advice_entries_version_id_entry_code_key" ON "advice_entries"("version_id", "entry_code");

-- CreateIndex
CREATE INDEX "advice_entries_version_id_partition_idx" ON "advice_entries"("version_id", "partition");

-- AddForeignKey
ALTER TABLE "advice_entries" ADD CONSTRAINT "advice_entries_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "advice_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;