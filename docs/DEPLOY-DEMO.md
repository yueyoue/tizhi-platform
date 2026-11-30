# 演示环境部署（飞牛 fnOS / Docker Compose）

面向「装 APK 就能演示」的最小后端：API + PostgreSQL，宿主端口 **3366**（容器内 3000）。

## 1 组成与口径

| 项 | 说明 |
| --- | --- |
| API | `apps/api`（NestJS），镜像由 `apps/api/Dockerfile` 构建；容器启动先 `db:migrate` 再开始服务 |
| 数据库 | PostgreSQL 16，数据卷 `./data/postgres` |
| 对象存储 | **不启用**：演示商品无图片，客户端用文字占位；上传接口不在演示范围 |
| 运行模式 | 必须 `NODE_ENV=development`——`production` 会硬拦演示登录、Mock 支付与默认 S3 密钥 |
| 演示登录 | `DEMO_LOGIN_ENABLED=true`，`POST /v1/auth/demo-login`，手机号 `13900000000` |
| 演示商品 | seed 默认不写商品；用 `SEED_DEMO_CATALOG=true` 的一次性 `seed` 服务写入（3 商品 / 4 SKU / 2 分类 / 6 标签） |

## 2 一次性部署

```bash
# 1) 准备目录（飞牛上普通用户在 /vol1 下建目录需要 sudo）
sudo mkdir -p /vol1/docker/tizhi-demo
sudo chown "$USER":Users /vol1/docker/tizhi-demo
cd /vol1/docker/tizhi-demo

# 2) 拉源码（仅作构建上下文；建议 --depth 1）
git clone --depth 1 https://github.com/yueyoue/tizhi-platform.git src

# 3) 准备 compose：从仓库复制模板
cp src/ops/docker-compose.demo.yml ./docker-compose.yml
#    把 3 处 CHANGE_ME_* 换成随机值（同一个 PG 口令要成对替换）
sed -i "s/CHANGE_ME_PG_PASSWORD/$(openssl rand -hex 12)/g; s/CHANGE_ME_TOKEN_SECRET/$(openssl rand -hex 24)/g" docker-compose.yml

# 4) 起服务（首次构建约 10–20 分钟，取决于机器）
docker compose up -d --build

# 5) 写演示商品
docker compose --profile tools run --rm seed
```

也可以在飞牛「Docker → Compose」界面粘贴同样的 compose；但构建上下文依赖 `./src` 源码目录，先按上面第 2 步克隆更省事。

## 3 验证

```bash
curl -s http://127.0.0.1:3366/v1/health            # {"status":"ok",...}
curl -s 'http://127.0.0.1:3366/v1/products?limit=10' | head -c 300   # total=3
curl -s -X POST http://127.0.0.1:3366/v1/auth/demo-login \
  -H 'Content-Type: application/json' \
  -d '{"phone":"13900000000","deviceId":"deploy-check"}'            # 200 + accessToken
```

手机浏览器先打开 `http://<NAS 局域网 IP>:3366/v1/health`，能通再装包。

## 4 出 APK（指向演示后端）

用仓库 CI 手动出包（推荐，免本地 Android SDK）：

1. GitHub → Actions → `ci` → Run workflow；
2. `api_base_url` 填 `http://<NAS 局域网 IP>:3366`；
3. 跑完下载 `app-debug` artifact 里的 `app-debug.apk`。

本地有 Android SDK 时等价命令：

```bash
cd apps/android
./gradlew :app:assembleDebug -PapiBaseUrl=http://<NAS 局域网 IP>:3366
```

不传 `apiBaseUrl` 时默认 `http://10.0.2.2:3000`（仅模拟器可达）。

## 5 更新版本

```bash
cd /vol1/docker/tizhi-demo/src && git pull --ff-only
cd .. && docker compose up -d --build api
```

迁移随容器启动自动执行（`db:migrate`）；`seed` 幂等，重复执行不会覆盖已改价/已扣库存的 SKU。

## 6 排错

| 现象 | 排查 |
| --- | --- |
| 演示登录 404 | `DEMO_LOGIN_ENABLED` 不是 `"true"`，或 `NODE_ENV=production` |
| `/v1/products` 为空 | 没跑 `seed`，或跑 seed 时没带 `SEED_DEMO_CATALOG=true` |
| 手机连不上 | 不在同一网段 / NAS 防火墙未放行 3366；先用手机浏览器访问 `/v1/health` 验证 |
| 拉 `postgres:16` 超时 | 镜像站抖动，重试；或 `docker pull docker.m.daocloud.io/library/postgres:16 && docker tag docker.m.daocloud.io/library/postgres:16 postgres:16` |
| 构建很慢 | 首次导出镜像层约 10–20 分钟；后续改代码走缓存增量 |
| 日志里 Prisma 提示缺 openssl | `node:22-bookworm-slim` 未装 openssl 的告警，当前不影响连库；需要消除可在 Dockerfile 加 `apt-get install -y openssl` |

## 7 安全边界

- 仅局域网演示：演示登录等于免密登录，**不要暴露公网**；
- 口令/密钥只写在本机 `docker-compose.yml`（模板里的 `CHANGE_ME_*` 不要提交真实值）；
- 生产化还差：`NODE_ENV=production`、真实短信登录、微信支付与退款联调、HTTPS + 域名、备案与隐私合规。