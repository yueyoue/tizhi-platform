#!/bin/bash
# CI 一致性验证入口（devcontainer 作业内执行）：
# 1) compose 栈里的 api 容器已起且 /v1/health 可用（pg+minio+api 一键起验证）
# 2) 容器内 pnpm test 通过（应与 api 作业在裸 runner 上的结果一致）
set -euo pipefail

ok=0
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  if node -e "fetch('http://api:3000/v1/health').then((r) => r.json()).then((j) => console.log('api health:', JSON.stringify(j))).catch((e) => { console.error(String(e)); process.exit(1); })"; then
    ok=1
    break
  fi
  echo "api 尚未就绪，等待重试 (${i}/12)"
  sleep 5
done
if [ "$ok" != "1" ]; then
  echo "api 健康检查失败"
  exit 1
fi

pnpm test
