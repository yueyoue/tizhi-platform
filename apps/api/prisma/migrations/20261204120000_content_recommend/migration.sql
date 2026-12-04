-- T4.1–T4.4 内容发布流、内容前台、推荐位埋点与四模式开关（需求 §4.4 / §4.5）

-- CreateEnum
CREATE TYPE "ContentCategory" AS ENUM ('constitution', 'ingredient', 'season', 'lifestyle');
CREATE TYPE "ContentStatus" AS ENUM ('draft', 'review', 'published', 'rejected');
CREATE TYPE "TrackingEventType" AS ENUM ('view', 'click', 'order');

-- CreateTable
CREATE TABLE "contents" (
    "id" TEXT NOT NULL,
    "content_no" TEXT NOT NULL,
    "category" "ContentCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "cover_key" TEXT,
    "author_id" TEXT NOT NULL,
    "reviewer_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "published_at" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "ContentStatus" NOT NULL DEFAULT 'draft',
    "reject_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_versions" (
    "id" TEXT NOT NULL,
    "content_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "category" "ContentCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "reviewer_id" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_product_links" (
    "id" TEXT NOT NULL,
    "content_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_product_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tracking_events" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "client_type" TEXT NOT NULL,
    "event_type" "TrackingEventType" NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tracking_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feature_switches" (
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feature_switches_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "contents_content_no_key" ON "contents"("content_no");
CREATE INDEX "contents_status_category_published_at_idx" ON "contents"("status", "category", "published_at");
CREATE UNIQUE INDEX "content_versions_content_id_version_key" ON "content_versions"("content_id", "version");
CREATE UNIQUE INDEX "content_product_links_content_id_product_id_key" ON "content_product_links"("content_id", "product_id");
CREATE INDEX "tracking_events_user_id_created_at_idx" ON "tracking_events"("user_id", "created_at");
CREATE INDEX "tracking_events_target_type_target_id_created_at_idx" ON "tracking_events"("target_type", "target_id", "created_at");

-- AddForeignKey
ALTER TABLE "content_versions" ADD CONSTRAINT "content_versions_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "content_product_links" ADD CONSTRAINT "content_product_links_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
