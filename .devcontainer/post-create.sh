#!/bin/bash
# 开发容器就绪脚本：激活 pnpm → 安装依赖 → Prisma 客户端 → 迁移 → 种子
# 与 CI 的 .nvmrc 同为 Node 22；DATABASE_URL 指向 compose 内 postgres 服务
set -euo pipefail

export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
sudo corepack enable
corepack prepare pnpm@9.15.0 --activate

pnpm install --frozen-lockfile
pnpm --filter api exec prisma generate
pnpm --filter @tizhi/shared build
pnpm --filter api db:migrate
pnpm --filter api db:seed
