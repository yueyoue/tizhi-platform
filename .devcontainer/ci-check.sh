#!/bin/bash
# CI 一致性验证入口（devcontainer 作业内执行）：
# 1) compose 栈里的 api 容器已起且 /v1/health 可用（pg+minio+api 一键起验证）
# 2) 容器内 pnpm test 通过（应与 api 作业在裸 runner 上的结果一致）
set -euo pipefail

node -e "fetch('http://api:3000/v1/health').then((r) => r.json()).then((j) => console.log('api health:', JSON.stringify(j))).catch((e) => { console.error(e); process.exit(1); })"
pnpm test
