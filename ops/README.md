# 本地一键起基础服务：docker compose -f ops/docker-compose.yml up -d
# - postgres:16 → DATABASE_URL=postgresql://postgres:test@localhost:5432/tizhi
# - minio → S3 兼容对象存储（本地），Console http://localhost:9001
# api 容器在 T0.9 接入；迁移：pnpm --filter api exec prisma migrate deploy
