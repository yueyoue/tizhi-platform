# ops — 本地与开发容器一键起

## 开发容器（推荐）

- VS Code / Cursor：打开仓库 → 「Reopen in Container」；Codespaces：直接创建
- 自动起 `postgres + minio + api` 三件套，`post-create.sh` 安装依赖并完成 Prisma 迁移与种子
- Node 22（与 `.nvmrc` / CI 同版本）；`DATABASE_URL` 已指向容器内 postgres 服务

## 纯 docker compose

```bash
docker compose -f ops/docker-compose.yml up -d   # pg + minio + api + dev
```

- postgres:16 → `DATABASE_URL=postgresql://postgres:test@localhost:5432/tizhi`
- minio → S3 兼容对象存储（本地），镜像为 pgsty/silo（MinIO 社区维护分支，兼容配置与数据格式），Console http://localhost:9001
- api → http://localhost:3000 （`GET /v1/health` 探活；镜像见 `apps/api/Dockerfile`）
- dev → 开发壳（不跑服务；`docker compose exec dev bash` 进入）

## 一致性验证

CI 的 `devcontainer` 作业用 devcontainers/ci 在真实开发容器内执行 `.devcontainer/ci-check.sh`：

1. `api` 容器 `/v1/health` 可用（证明 pg+minio+api 全部拉起）；
2. `pnpm test` 全绿（与 `api` 作业的测试结果一致）。
