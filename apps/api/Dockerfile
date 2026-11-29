# 业务 API 容器镜像（T0.9 开发栈一键起；部署强化与瘦身见后续任务）
FROM node:22-bookworm-slim

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /app
RUN corepack enable

# 先拷贝清单安装依赖（利用层缓存；admin/contracts 仅需清单对齐 workspace 与锁文件）
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/admin/package.json apps/admin/
COPY packages/shared/package.json packages/shared/
COPY packages/config/package.json packages/config/
COPY packages/contracts/package.json packages/contracts/
RUN pnpm install --frozen-lockfile

# 再拷贝源码并构建（shared 先于 api；prisma 客户端随镜像生成）
COPY apps/api apps/api
COPY packages/shared packages/shared
COPY packages/config packages/config
RUN pnpm --filter @tizhi/shared build \
  && pnpm --filter api exec prisma generate \
  && pnpm --filter api build

EXPOSE 3000
CMD ["sh", "-c", "pnpm --filter api db:migrate && pnpm --filter api start"]
