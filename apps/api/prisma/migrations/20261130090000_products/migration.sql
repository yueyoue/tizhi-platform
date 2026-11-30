-- T3.1 商品与 SKU（平台自营商品模型；SKU 规格组合唯一；图片对象存储 key 列表）
-- 安全验收：S5 商品文案写入过合规引擎（服务层）；S6 图片私有桶签名 URL（服务层）；金额整数分（S1）

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('draft', 'on_sale', 'off_shelf');

-- CreateEnum
CREATE TYPE "SkuStatus" AS ENUM ('enabled', 'disabled');

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "selling_point" TEXT,
    "detail" TEXT NOT NULL DEFAULT '',
    "status" "ProductStatus" NOT NULL DEFAULT 'draft',
    "image_keys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "attributes" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_skus" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "spec" TEXT NOT NULL,
    "price_cents" INTEGER NOT NULL,
    "cost_cents" INTEGER,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "status" "SkuStatus" NOT NULL DEFAULT 'enabled',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_skus_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "products_code_key" ON "products"("code");

-- CreateIndex
CREATE INDEX "products_status_idx" ON "products"("status");

-- CreateIndex
CREATE UNIQUE INDEX "product_skus_product_id_spec_key" ON "product_skus"("product_id", "spec");

-- CreateIndex
CREATE INDEX "product_skus_product_id_status_idx" ON "product_skus"("product_id", "status");

-- AddForeignKey
ALTER TABLE "product_skus" ADD CONSTRAINT "product_skus_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
