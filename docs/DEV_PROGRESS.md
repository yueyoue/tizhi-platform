# 中医体质养生平台 — 开发执行计划与进度 V1.1

- 编制时间：2026-11-29（V1.1 修订）
- 修订记录：V1.0 初版；V1.1 新增 §2.5 小程序预留项，并修订 T0.2 / T1.1 / T2.10 / T3.5 与风险表
- 需求依据：《中医体质养生平台-需求文档 V2.1（含体质评测模块设计）》
- 开发模式：AI 逐项开发 → 推送 GitHub → Actions 编译测试 → 更新本文件进度表
- 适用前提：开发机不搭建本地环境，编译与测试全部在 GitHub 完成

---

## 0 结论速览

### 0.1 仓库：单仓 monorepo，不要拆成两个

**结论：放一个仓库。** 不是三仓，也不是两仓。

| 方案 | 评价 | 原因 |
| --- | --- | --- |
| **单仓 monorepo（推荐）** | 采用 | 契约同源、一次 PR 改三处、单一 CI、单人维护成本最低 |
| 后端+后台一仓、安卓一仓（2 仓） | 可接受的次选 | 后台与后端发布节奏绑定，可分；但契约仍需跨仓同步 |
| 后端 / 后台 / 安卓 三仓 | 不推荐 | 一次契约变更要开三个 PR，AI 开发时极易版本漂移 |

理由展开：

1. **契约同源**：本项目最紧的耦合是「评测数据结构」和「商品/订单结构」。这些一旦变更，API、后台表单、安卓模型三处都要改。单仓下一个 PR 就能同时改完，CI 一次验证；分仓则要三个 PR、三次 review、还可能漏掉一处。
2. **原子提交**：V2.1 里大量约束是"跨端一致"的（如结论卡四要素、标签必须来自映射配置）。单仓能用共享常量/枚举锁住，分仓只能靠人工对齐。
3. **单一 CI**：一个 `.github/workflows/ci.yml` 管三端，path filter 决定跑哪些 job。分仓要维护三份几乎相同的 workflow。
4. **单人维护**：你不是多团队协作，跨仓 PR 协调是纯成本，没有收益。
5. **AI 开发的适配性**：AI 在单仓里能一次读到全部上下文（契约、测试、约束），改动一致性显著高于分仓。

**什么时候该拆**（现在都不满足）：

- 安卓有了独立团队与独立发布节奏；
- 仓库体积超过 2GB 或 clone 超过 1 分钟；
- 需要给外包/兼职开只读权限，而不想暴露全仓。

**如果坚持分仓**，最小区分是两仓：`platform-core`（api + admin + shared）+ `platform-android`。契约从 core 仓发布为 npm 包或 OpenAPI 文件，安卓仓按 tag 拉取。别做三仓。

### 0.2 技术栈：自研（路线 B），统一一条链

| 层 | 选型 | 理由 |
| --- | --- | --- |
| 后端 API | Node + TypeScript（NestJS） | 与后台同语言、AI 生成质量高、CI 快、无 PHP 环境依赖 |
| 后台 Web | React + TypeScript + Vite + Arco/AntD | 表单/表格密集，组件库成熟 |
| 安卓 | Kotlin + Jetpack Compose | 你的主场，一套包单商户无需多租户 |
| 数据库 | PostgreSQL 16 + Prisma | 迁移可版本化，CI 用 service container 即可 |
| 契约 | OpenAPI 3.1（由代码生成，再生成 TS/Kotlin 客户端） | 三方共用同一份定义，防止漂移 |
| 对象存储 | S3 兼容（本地用 pgsty/silo 容器，MinIO 社区维护分支） | CI 可跑，未来换云不改代码（注：minio/minio 已于 2026-09 被官方从 Docker Hub 删除） |

> **为什么不走 ShopXO fork**：AI 在陌生 PHP 代码上改核心表（订单/商品/结算）出错率高，Actions 里跑 PHP+MySQL 也比 Node+Postgres 麻烦；而 V2.1 已收缩为单商户自营，ShopXO 的主要优势（现成商城）换来的是"永久 fork + 补丁手工合并"。若你仍想走 ShopXO，受影响的是 T0.2/T0.3/T3.1–T3.5（改为二次开发任务），P1/P2/P4/P5 基本不变。

### 0.3 "本地不搭环境、全在 GitHub 编译测试"——能做到，但有 3 处必须人工

**能自动化验证的**：编译、类型检查、单元测试、集成测试（容器内）、构建产物（APK / Web dist / Docker 镜像）、契约漂移、lint/格式、覆盖率门槛。

**不能自动化验证、必须人工确认的**：

| # | 环节 | 为什么 CI 不行 | 建议做法 |
| --- | --- | --- | --- |
| 1 | 真机 UI 与交互 | Runner 无 GUI；模拟器在 CI 里跑 instrumentation 成本高、易超时 | 每个 UI 任务在 PR 里附真机截图/录屏；你本地装一次 APK 验收 |
| 2 | 外部凭证联调 | 无商户号、短信通道、大模型 key、发票资质 | 全部抽象 Provider + Mock，CI 用 Mock 跑；真实联调用你的账号单独验证一次 |
| 3 | 3D 小人视觉 | AI 生成不了 3D 角色资产 | 先用"人体轮廓占位图 + 标签锚点坐标"跑通逻辑；素材到位后只换图不改代码 |

另外两点现实约束：

- **盲写循环慢**：AI 写完推上去才能知道编不编得过，一次 5–10 分钟。所以任务粒度要小，且**每个任务先绿再开下一个**，不要并行堆三四个未编译通过的任务。
- **配额**：Free 计划私有仓约 2000 分钟/月（以 GitHub 官方当前套餐为准）。安卓构建 6–10 分钟/次，所以安卓 job 只在 PR 与 main 推送时跑，日常靠 lint+unit 快反馈。

---

## 1 仓库结构

```
platform/                          ← 仓库根
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                 ← 主流水线（path filter + 三端 job）
│   │   └── release.yml            ← 安卓签名出包
│   ├── pull_request_template.md
│   └── CODEOWNERS（可选）
├── .devcontainer/devcontainer.json ← Codespaces 与 CI 同镜像
├── apps/
│   ├── api/                       ← NestJS + Prisma
│   │   ├── prisma/{schema.prisma,migrations/,seed/}
│   │   └── src/modules/{auth,user,consent,assessment,report,ai,compliance,
│   │                     product,order,payment,logistics,aftersale,content,
│   │                     recommend,admin,audit}/
│   ├── admin/                     ← React + Vite 后台
│   │   └── src/{pages,components,api,stores}/
│   └── android/                   ← Gradle 独立工程
│       ├── settings.gradle.kts
│       ├── app/
│       └── core/{common,network,design,database}/ + feature/{assessment,shop,mine}/
├── packages/
│   ├── contracts/                 ← OpenAPI 源 + 生成的 TS 客户端
│   ├── shared/                    ← 常量、枚举、错误码、词库（禁用词/标签/食材白名单）
│   └── config/                    ← eslint / tsconfig / prettier 共享配置
├── ops/
│   ├── docker-compose.yml         ← postgres + minio + api
│   └── seed-data/                 ← 样例题库、商品样例
├── docs/
│   ├── requirements-v2.1.md       ← 需求文档（入库，供 AI 随时读）
│   └── DEV_PROGRESS.md            ← 本文件
└── package.json / pnpm-workspace.yaml / turbo.json / .nvmrc / .editorconfig
```

要点：

- **安卓独立 Gradle 工程**：`apps/android/settings.gradle.kts` 自带，根目录不放 Gradle 文件，避免 Node 工具链被拖慢。
- **契约在 packages/contracts**：CI 会重新生成并比对，产物有 diff 即失败（防手改漂移）。入库产物必须与「已有产物存在时」的生成结果逐字节一致：`openapi-generator` 不覆盖已存在的 kotlin test 文件，重生成时 `.openapi-generator/FILES` 不列这些条目；修正产物时不能直接把「首次生成」的 artifact 整套搬入，需按 CI diff 逐项对齐。在 Windows 上改写生成产物必须写成 LF——Python 文本写入默认把 `\n` 转成 CRLF，会让整个文件变成一条 diff。
- **量表题库当前为占位题（待办：真题）**：T2.1 入库的是 27 道**占位题**（题干带 `【占位】`、`scale_versions.placeholder = true`、接口原样返回该标记），只用于打通链路，不是 GB/T 46939—2025 正文。真题到位后的替换步骤：改 `apps/api/src/modules/scale/scale-checksum.ts` 的 `placeholderQuestions()`（题干/维度归属/反向规则）→ 版本升到 `1.0.0` → `placeholder` 置 `false`，服务与接口无需改动；同版本内改内容会被 seed 的 checksum 守卫直接拒绝。
- **词库在 packages/shared**：禁用词、标签枚举、食材白名单是**代码资产**，不是后台随便改的配置——需要走 PR 才能改，这样每次变更都有评审与测试。
- **合规引擎与 AI 校验吃同一份词库**：`packages/shared/src/compliance.ts` 的 C1–C9 直接 import `ai.ts` 的禁用词正则与 `AI_FOREIGN_CONCLUSION_TERMS`，改词只改一处；剂量规则只对建议/报告/AI 生效（商品「净含量 300g」必须放行），体质名规则只对商品/评价/客服生效（报告里的「以气虚质为主」是 §4.1.8 要求的分法表述）。后台只有只读面，没有写接口。

---

## 2 分支、提交与 PR 规范

| 项 | 约定 |
| --- | --- |
| 主分支 | `main`，开启保护：仅允许 PR 合并、CI 必须绿、线性历史（squash merge） |
| 功能分支 | `feat/T2.2-scoring-engine`（ID + 短横线描述） |
| 修复分支 | `fix/T3.5-payment-idempotency` |
| 提交信息 | Conventional Commits：`feat(assessment): 计分引擎` / `fix(order): 修正退款状态机` |
| PR 标题 | 与首个提交同格式，必须带任务 ID |
| PR 大小 | **变更 ≤ 400 行**（生成代码除外）；超出先拆任务 |
| PR 正文 | 用模板（见 §6.3），必须写清：对应需求章节、验收项、CI 结果、遗留问题 |

`main` 每次合并都必须是"可编译 + 测试全绿"的状态——这是让 AI 连续开发的唯一安全底线。

---

## 2.5 小程序预留项（必须在 P0–P3 内落地）

后期要接微信小程序。接口层不需要改架构（单仓 monorepo + OpenAPI 契约先行已覆盖），但有五处必须现在留口子，否则后期要迁移数据或重写链路。

| # | 预留项 | 落地位置 | 具体做法 | 后期补的代价 |
| --- | --- | --- | --- | --- |
| 1 | 账号模型解耦 | T1.1 | 用户主键用内部 `user_id`；新增 `identity(user_id, provider, external_id, unionid, created_at)`，provider ∈ {phone, wxapp, wxmini, wxmp}；`AuthProvider.verify(凭证) → userId`；**禁止把手机号做唯一主键或外键** | 迁移全量用户、改所有关联表 |
| 2 | 支付类型参数化 | T3.5 | `PaymentProvider.createOrder({ tradeType, openId?, amount, subject, orderNo })`，tradeType ∈ {APP, JSAPI}；微信小程序传 openid；支付宝小程序走 `alipay.trade.create` + `my.tradePay` | 重写支付与回调链路 |
| 3 | 结果页渲染与端解耦 | T2.10 | 结果页做 **H5**（服务端渲染或静态页），APP 用 WebView 加载；标签与部位坐标由同一份配置 JSON 驱动；预留 `ResultRenderer` 抽象 | 小程序需用 Canvas 重写一套，视觉难以一致 |
| 4 | 端能力矩阵 | T0.2 | 所有接口带 `x-client`（android / wxmini / web）；新增 `GET /v1/client/capabilities` 按端返回功能开关（assessment / aiReport / content / shop）；前端按开关渲染 | 小程序审核砍功能时只能改代码并重新提审 |
| 5 | 版本与域名规范 | T0.2 / T0.4 | 全站 API 前缀 `/v1`；独立 API 域名（HTTPS + 已备案），不用 IP 或测试域名；媒体资源独立 CDN 域名，便于加入小程序域名白名单 | 老版本客户端随 APP 升级被破坏；域名未备案无法接入 |

补充三条：

1. **unionid 与账号打通**：APP、小程序、公众号要共用同一账号，需将三者绑定同一微信开放平台主体。现在不绑定，但 `unionid` 字段必须先留。
2. **web-view 白名单**：小程序 `web-view` 有业务域名校验，不能跳任意域名。结果页 H5 与 3D 素材所在域名要提前规划进白名单。
3. **支付产品分别开通**：小程序与 APP 共用同一商户号，但在商户平台需分别开通「APP 支付」与「JSAPI 支付」。

**验收要求（可自动断言）**：

- 缺少 `x-client` 的请求落默认端 android，有单测；
- `/v1/client/capabilities` 对三类端返回不同开关，有单测；
- 支付下单用例覆盖 `tradeType=APP` 与 `tradeType=JSAPI`（Mock），JSAPI 缺 openid 时报错；
- 结果页 H5 在 WebView 内可加载并渲染标签，真机截图入 PR；
- 路由表扫描：全部带 `/v1` 前缀，无裸路由。

---

## 3 CI 方案（GitHub Actions）

### 3.1 job 划分

| job | 触发路径 | 内容 | 典型耗时 |
| --- | --- | --- | --- |
| `contract` | `packages/contracts/**`、`apps/api/**` | 生成 OpenAPI 与客户端，检查产物 diff 为空 | 2–3 min |
| `api` | `apps/api/**`、`packages/shared/**` | pnpm install → prisma migrate（PG service）→ lint → 单测 → 覆盖率门槛 | 3–5 min |
| `web` | `apps/admin/**` | 类型检查 → build → 产物上传 | 2–3 min |
| `android` | `apps/android/**` | JDK17 + SDK → lint → 单测 → assembleDebug → APK 上传 | 6–10 min |
| `e2e`（可选，nightly） | 全仓 | 起容器栈 → 跑评测主链路 API 测试 | 5–8 min |

### 3.2 workflow 骨架

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  changes:
    runs-on: ubuntu-latest
    outputs:
      api: ${{ steps.f.outputs.api }}
      web: ${{ steps.f.outputs.web }}
      android: ${{ steps.f.outputs.android }}
    steps:
      - uses: actions/checkout@v4
      - id: f
        uses: dorny/paths-filter@v3
        with:
          filters: |
            api: ['apps/api/**','packages/**','ops/**']
            web: ['apps/admin/**','packages/**']
            android: ['apps/android/**','packages/contracts/**']

  api:
    needs: changes
    if: needs.changes.outputs.api == 'true'
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: test
          POSTGRES_DB: test
        ports: ['5432:5432']
        options: >-
          --health-cmd pg_isready --health-interval 10s
          --health-timeout 5s --health-retries 5
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter api prisma migrate deploy
        env: { DATABASE_URL: postgresql://postgres:test@localhost:5432/test }
      - run: pnpm --filter api lint
      - run: pnpm --filter api test -- --coverage
        env: { DATABASE_URL: postgresql://postgres:test@localhost:5432/test }

  android:
    needs: changes
    if: needs.changes.outputs.android == 'true'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 17 }
      - uses: android-actions/setup-android@v3
      - uses: gradle/actions/setup-gradle@v4
      - run: ./gradlew :app:assembleDebug testDebugUnitTest --no-daemon
        working-directory: apps/android
      - uses: actions/upload-artifact@v4
        with:
          name: app-debug
          path: apps/android/app/build/outputs/apk/debug/*.apk
```

要点：`concurrency` 防止重复跑；`--no-daemon` 避免 runner 卡住；Gradle 缓存由 `setup-gradle` 自动管理；APK 作为 artifact 可直接下载安装。

### 3.3 Secrets 清单（一个都不要提交进仓库）

| 名称 | 用途 | 何时需要 |
| --- | --- | --- |
| `ANDROID_KEYSTORE_BASE64` / `ANDROID_KEYSTORE_PASSWORD` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD` | 安卓 release 签名 | T5.7 |
| `LLM_API_KEY` | 大模型调用（CI 用 Mock，不需要） | 真机联调时 |
| `WECHAT_APPID` / `WECHAT_MCHID` / `WECHAT_API_V3_KEY` / `WECHAT_CERT_PEM` | 微信支付 | T3.5 真实联调 |
| `SMS_PROVIDER_KEY` | 短信验证码 | T1.1 真实联调 |
| `S3_ENDPOINT` / `S3_AK` / `S3_SK` | 对象存储 | 部署阶段 |

原则：**CI 里一律用 Mock Provider**，Secrets 只在需要真实联调时读；仓库里只放 `.env.example`。

### 3.4 Codespaces 可选加速

`.devcontainer/devcontainer.json` 用与 CI 相同的镜像，好处是：AI 与你在 Codespaces 里跑出的结果和 CI 一致，不会出现"我这儿能跑"。Free 额度有限（以官方当前套餐为准），只在需要现场调试时开。

---

## 4 单项任务执行 SOP

每个任务固定 6 步，不要跳步：

1. **取任务**：打开本文件进度表，找到下一个「未开始」且依赖已满足的 ID。
2. **读依据**：读 `docs/requirements-v2.1.md` 对应章节（任务表里已标），确认约束与禁止项。
3. **建分支**：`feat/T2.2-scoring-engine`。
4. **先写验收再写实现**：先提交测试骨架（失败），再写实现让它变绿。SQL 变更走 Prisma migration，不手改库。
5. **推 PR**：跑一次 CI，红了就修，绿了再写 PR 正文（对应章节、验收项、CI 链接、遗留问题、截图/录屏）。
6. **合并 + 更新进度表**：squash 合并到 main；把进度表该行改为「已验证」并填 PR 号、CI run 链接、完成日期；如产生新约束，同步写进「遗留与决策记录」。

**完成定义（DoD）——四项齐全才算完**：

- 代码 + 迁移（如有）+ 测试（覆盖正常/边界/异常三类）；
- CI 三作业中相关 job 全绿；
- PR 正文写明对应需求章节与逐条验收结果；
- 进度表已更新。

### 4.1 给 AI 的任务提示词模板

```
任务：T2.2 计分与判定引擎
依据：docs/requirements-v2.1.md §4.1.6、§4.1.2；附录 D D-2
范围：apps/api/src/modules/assessment/scoring/**（不得改动其他模块）
要求：
- 纯函数，无 IO、无副作用、不调用大模型
- 输入 { answers: {itemId,score}[] }，输出 { primary, secondary[] }
- 遵守：反向计分、转化分公式、阈值判定、多体质并列取前二
禁止：修改量表配置；把判定逻辑写进 controller；硬编码题干文本
测试：全 1 分、全 5 分、阈值上下各一例、两体质并列、缺项应报错
交付：PR 标题 feat(assessment): scoring engine；变更 ≤400 行；CI 绿
完成后：更新 docs/DEV_PROGRESS.md 中 T2.2 行
```

模板里三样东西最有用：**依据章节**（防跑偏）、**禁止项**（防越界改）、**测试用例清单**（防糊弄）。

---

## 5 任务清单

规模：S ≈ 半天、M ≈ 1–2 天、L ≈ 3–4 天（AI 连续开发口径）。

### P0 基建（先让三端空壳能编译）

| ID | 任务 | 关键产出 | 验收（可自动） | 依赖 | 规模 |
| --- | --- | --- | --- | --- | --- |
| T0.1 | 仓库骨架 | pnpm workspace + turbo + 目录 + 根脚本 + .gitignore/.editorconfig/.nvmrc | `pnpm -w lint` 通过；CI 绿 | — | S |
| T0.2 | API 骨架 | NestJS + TS strict + **`/v1` 全局前缀** + `x-client` 中间件 + `/health` + 统一错误体 + 结构化日志 + env schema 校验 + **`GET /v1/client/capabilities`** | `/health` 与 capabilities 返回 200；env 缺项启动即失败；缺 `x-client` 落默认端；路由表无裸路由 | T0.1 | M |
| T0.3 | 数据库与迁移 | Postgres + Prisma + 初始迁移 + seed 框架 + docker-compose | `migrate deploy` 成功；CI 用 service 跑通 | T0.1 | M |
| T0.4 | 契约先行 | OpenAPI 自动生成 + 生成 TS/Kotlin 客户端 + diff 检查 | 重新生成后产物 diff 为空 | T0.2 | M |
| T0.5 | 后台骨架 | Vite+React+TS+路由+布局+请求层+登录占位 | `build` 产出 dist | T0.1 | M |
| T0.6 | 安卓骨架 | Gradle+Compose 多模块（core-network/design/feature-assessment）+ 主题 + 导航 + Mock 数据源 | `assembleDebug` 成功并上传 APK | T0.1 | L |
| T0.7 | CI 三作业 | ci.yml（path filter + 缓存 + artifact） | PR 触发三 job 全绿；二次跑命中缓存 | T0.2/T0.5/T0.6 | M |
| T0.8 | 质量门 | eslint/prettier/ktlint/detekt + 后端单测覆盖率 ≥60% | 故意写坏一处 lint → CI 红 | T0.7 | S |
| T0.9 | 统一开发容器 | devcontainer + docker-compose 一键起（pg+minio+api） | 容器内 `pnpm test` 与 CI 结果一致 | T0.3 | S |

### P1 账号与合规底座

| ID | 任务 | 关键产出 | 验收 | 依赖 | 规模 |
| --- | --- | --- | --- | --- | --- |
| T1.1 | 验证码登录与身份模型 | SmsProvider 抽象 + Mock + 60s 频控 + 单日上限；**`user_id` 内部主键 + `identity(provider, external_id, unionid)` 表 + AuthProvider 接口** | 同号 1 分钟内二次请求被拒；同一 user 可挂 phone 与 wxmini 两个 identity；手机号非唯一主键 | T0.3 | M |
| T1.2 | 会话与令牌 | access/refresh + 设备绑定 + 撤销/登出 | 过期刷新成功；撤销后旧 token 失效 | T1.1 | M |
| T1.3 | 协议与同意 | 协议版本管理 + 同意记录 + **健康数据单独同意** | 未单独同意时评测接口返回 403 | T1.2 | M |
| T1.4 | 用户权利 | 导出/删除/撤回/注销（含冷却期） | 注销后账号不可登录；导出含全量健康数据 | T1.3 | M |
| T1.5 | RBAC + 审计 | 角色权限中间件 + 审计日志表（操作人/时间/IP/前后值） | 越权请求 403 且写审计；日志不可删 | T1.2 | M |
| T1.6 | 脱敏 | 手机号/地址/姓名服务端脱敏，前端拿不到明文 | 抓包断言响应无明文手机号 | T1.5 | S |

### P2 评测引擎与报告（本项目核心）

| ID | 任务 | 关键产出 | 验收 | 依赖 | 规模 |
| --- | --- | --- | --- | --- | --- |
| T2.1 | 量表配置 | 27 题结构（题干/选项/维度/反向/版本）+ 只读锁 + 样例题库 | 后台无法增删题；版本号随配置变更递增 | T0.3 | M |
| T2.2 | 计分与判定 | 纯函数：原始分→转化分→阈值→主体质+兼夹 | 全 1/全 5/阈值上下/并列/缺项 五类用例全绿 | T2.1 | L |
| T2.3 | 标签映射配置 | 题→维度→部位→标签短语（下拉枚举，禁自由输入） | 写入非枚举值被拒；接口返回按部位分组 | T2.1 | M |
| T2.4 | 评测会话 API | 创建/分屏保存/提交/幂等/未答完拒绝 | 重放同请求返回同一结果；缺项提交 400 | T2.2 | M |
| T2.5 | 建议条目库 | 四分区条目 + 食材白名单（目录枚举）+ 版本 | 写入目录外食材被拒 | T0.3 | M |
| T2.6 | 报告渲染与快照 | 服务端渲染 HTML + 四版本号落库 + 只读历史 | 改模板后历史报告内容不变 | T2.4/T2.5 | L |
| T2.7 | AI 网关 | schema 校验 + 词库校验 + 建议白名单 + 超时降级 + 缓存 + 留痕 | 篡改响应字段→校验失败→回落预置文案 | T2.6 | L |
| T2.8 | 合规引擎 `/check` | 词库 + 场景 + 命中记录 + 规则 ID | 六类场景样例各命中/放行正确 | T0.3 | M |
| T2.9 | 安卓答题流程 | 分屏 27 题 + 进度 + 返回修改 + 5 级选项 + 不允许"不确定" | 真机走完 4 屏可提交；截图入 PR | T0.6/T2.4 | L |
| T2.10 | 结果页（H5 + WebView） | **结果页改为 H5**：配置 JSON 驱动标签渲染 + 结论卡四要素 + 作答回看；APP 用 WebView 容器（预加载 + 骨架屏），预留小程序 `web-view` 复用 | H5 在 WebView 内正常渲染；四要素不可折叠；标签=配置内容；截图入 PR | T2.9 | L |
| T2.11 | 安卓建议页 | 四分区 + 无商品 + 食材清单入口 | 断言页内无品牌/链接 | T2.10 | M |
| T2.12 | 后台评测管理 | 量表只读/映射配置/建议库/快照查询 | 映射配置只能下拉；快照可检索 | T2.3/T2.6 | M |

### P3 商城（平台自营）

| ID | 任务 | 关键产出 | 验收 | 依赖 | 规模 |
| --- | --- | --- | --- | --- | --- |
| T3.1 | 商品与 SKU | 模型 + 后台 CRUD + 图片上传（S3/Mino） | CRUD 全流程；SKU 组合唯一性校验；S5 商品标题/卖点/详情/规格写入过合规引擎（命中即拒）；S6 图片魔数校验+5MB 上限+私有桶签名 URL；写操作全量审计 | T0.3 | L |
| T3.2 | 分类与属性标签 | 客观属性标签库 + **禁功效词校验** | 提交"祛湿"标签被拒 | T3.1/T2.8 | M |
| T3.3 | 购物车 | 加购/改量/失效处理（单商户无拆单） | 下架商品自动标记失效 | T3.1 | M |
| T3.4 | 订单与状态机 | 订单 + 商品快照 + 状态流转 + 防重复下单 | 非法状态跳转被拒；快照不随商品改价 | T3.3 | L |
| T3.5 | 支付适配层 | PaymentProvider 抽象（**含 `tradeType=APP/JSAPI` 与 `openId`**）+ Mock + 微信 APP 支付实现骨架 | 三态可测；JSAPI 分支缺 openid 时报错 | T3.4 | L |
| T3.6 | 支付回调与对账 | 验签 + 幂等 + 重试 + 日对账脚本 | 重复回调不重复改状态 | T3.5 | L |
| T3.7 | 发货与物流 | 发货单 + 物流查询抽象 + Mock | 发货后订单状态与物流号可查 | T3.4 | M |
| T3.8 | 售后与退款 | 七天无理由 + 部分退 + 退款状态流 | 部分退后金额与库存正确回滚 | T3.6 | L |
| T3.9 | 电子发票 | 申请流程 + 开票抽象 + Mock | 申请后状态可查；重复申请幂等 | T3.4 | M |
| T3.10 | 评价 | 购买校验 + 词库校验 + 商家回复 | 非购买用户评价被拒；含功效词被拦 | T3.4/T2.8 | M |
| T3.11 | 安卓商城 UI | 列表/详情/购物车/结算/订单/售后 | 真机走通下单闭环（Mock 支付）；截图 | T3.5/T3.8 | L |
| T3.12 | 后台订单管理 | 订单列表/发货/退款/售后处理 | 状态与操作一一对应 | T3.8 | M |
| T3.13 | 供货商域 | 供货商品/供货单/结算单；**接口不返回用户信息** | 越权断言：响应无手机号/地址 | T3.1 | L |

**P3 商城安全验收清单（S1–S9，每个商城任务的验收必须逐条对照；任务行中标注的 S 项为硬验收）**

| # | 安全要求 | 落点 | 验收方式 |
| --- | --- | --- | --- |
| S1 | 金额一律服务端计算，客户端价格不可信 | T3.3/T3.4/T3.5 | 下单用例：篡改价格请求被拒/以服务端价结算 |
| S2 | 支付回调验签 + 幂等 + 日对账 | T3.5/T3.6 | 重复回调不重复改状态 |
| S3 | 订单状态机服务端单控：防重复下单、非法状态跳转 | T3.4 | 非法状态跳转被拒；快照不随商品改价 |
| S4 | 越权防护：订单/售后按 owner 校验 + 审计留痕 | T3.4/T3.8/T3.12 | 越权读他人订单 403 且写审计 |
| S5 | 商品/评价/客服文案写入即过合规引擎（标题/卖点/详情/规格/标签/回复六位置） | T3.1/T3.2/T3.10/T5.1 | 禁词写入被拒；命中留痕可查 |
| S6 | 图片上传：类型白名单（含魔数校验）+ 大小上限 + 私有桶签名 URL | T3.1 | 伪造 Content-Type 上传被拒；响应 URL 带签名 |
| S7 | 供货商域接口不返回用户信息 | T3.13 | 越权断言：响应无手机号/地址 |
| S8 | 支付/对象存储等密钥不入库不入仓，仓库只放 .env.example | T3.5/T3.6 | 仓库无明文密钥（CI 质量门辅助检查） |
| S9 | 依赖锁定 + CI 质量门（lint/覆盖率/契约 diff）全程生效 | 全程 | 门禁红灯即阻塞合并（ci-ok） |

### P4 内容与推荐

| ID | 任务 | 关键产出 | 验收 | 依赖 | 规模 |
| --- | --- | --- | --- | --- | --- |
| T4.1 | 内容模型与发布流 | 撰写→预检→复核→发布→留痕（作者/审核人/版本） | 未复核不得发布；留痕可查 | T2.8 | M |
| T4.2 | 内容前台 | 列表/详情/分类 | 分页与详情正确；无商品挂载 | T4.1 | M |
| T4.3 | 推荐位与埋点 | "猜你喜欢" + 浏览/点击/下单事件 | 关闭开关后位置不展示 | T3.1 | M |
| T4.4 | 四模式开关 | 模式 1–4 独立开关 + 食材清单入口 | 全关时评测链路无商品入口 | T2.11/T4.3 | S |

### P5 合规收口与上架

| ID | 任务 | 关键产出 | 验收 | 依赖 | 规模 |
| --- | --- | --- | --- | --- | --- |
| T5.1 | 六入口校验接入 | 商品/内容/推荐语/AI/评价/客服统一调 `/check` | 六入口各一例命中被拦 | T2.8 | M |
| T5.2 | AI 标识注入 | 页面 + 导出长图 + 分享卡三处标识 | 三处均有；无关闭入口 | T2.10 | S |
| T5.3 | 关于页与资质公示 | 营业执照/食品经营许可/ICP/APP 备案/模型登记号 | 页面元素齐全（mock 图） | T0.5 | S |
| T5.4 | 隐私与 SDK 清单 | 隐私政策页 + SDK 清单 + 首启同意拦截 + 开屏可一键关闭 | 同意前无采集请求（抓包断言） | T1.3 | M |
| T5.5 | 数据报表 | GMV/订单/评测完成率/转化漏斗 | 口径与实际数据一致（用种子数据校验） | T3.4/T2.4 | M |
| T5.6 | 可观测 | 结构化日志 + 错误上报 + 关键指标 | 人为抛错可在上报端查到 | T0.2 | M |
| T5.7 | 出包流程 | release.yml + 签名 Secrets + 版本号 + APK artifact | 打 tag 自动出签名 APK | T0.7 | M |
| T5.8 | 上线自查自动化 | A1–A20 中可自动化的转为测试（约 14 条） | 自查脚本全绿 | P0–P5 | M |

---

## 6 进度表（每次合并后更新）

状态取值：`未开始` / `进行中` / `CI通过` / `已验证` / `阻塞`。

| ID | 任务 | 状态 | PR | CI | 完成日 | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| T0.1 | 仓库骨架 | 已验证 | [#1](https://github.com/yueyoue/tizhi-platform/pull/1) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46216312902) | 2026-11-29 | build/lint/test 全绿 |
| T0.2 | API 骨架 | 已验证 | [#2](https://github.com/yueyoue/tizhi-platform/pull/2) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46216974060) | 2026-11-29 | env 校验/x-client/capabilities/统一错误体均有单测与 e2e |
| T0.3 | 数据库与迁移 | 已验证 | [#3](https://github.com/yueyoue/tizhi-platform/pull/3) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46217316921) | 2026-11-29 | Prisma+PG16；CI service 内 migrate deploy + seed 跑通 |
| T0.4 | 契约先行 | 已验证 | [#4](https://github.com/yueyoue/tizhi-platform/pull/4) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46218388865) | 2026-11-29 | OpenAPI→TS/Kotlin 客户端；CI 重生成 diff 为空；产物为 OpenAPI 3.0 |
| T0.5 | 后台骨架 | 已验证 | [#5](https://github.com/yueyoue/tizhi-platform/pull/5) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46218948630) | 2026-11-29 | build 产出 dist；请求层含 x-client=web |
| T0.6 | 安卓骨架 | 已验证 | [#6](https://github.com/yueyoue/tizhi-platform/pull/6) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46219695062) | 2026-11-29 | Gradle+Compose 多模块（core/{common,network,design}+feature/assessment+app）；assembleDebug+单测绿；APK artifact 可下载；真机验收通过（2026-11-29 截图确认：题目列表/国标标注/无布局异常） |
| T0.7 | CI 三作业 | 已验证 | [#7](https://github.com/yueyoue/tizhi-platform/pull/7) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46221686730) | 2026-11-29 | changes+contract/api/web/android 路径过滤；pnpm/Gradle 缓存二次跑命中（attempt 2 仅 79s）；artifact×3；docs-only 变更全 job 跳过 |
| T0.8 | 质量门 | 已验证 | [#8](https://github.com/yueyoue/tizhi-platform/pull/8) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46224090479) | 2026-11-29 | prettier/eslint/ktlint/detekt 四门禁 + 后端覆盖率≥60% + ci-ok 汇总（分支保护 required check 已切至 ci-ok）；破坏性验证红灯→恢复绿 |
| T0.9 | 统一开发容器 | 已验证 | [#9](https://github.com/yueyoue/tizhi-platform/pull/9) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46228132446) | 2026-11-29 | devcontainer.json+post-create.sh+compose 一键起 pg/minio/api；CI 用 compose 驱动同一 dev 服务做「容器内 pnpm test 与 CI 结果一致」验证（6 套 18 用例全绿）；devcontainers/ci 与 `devcontainer up` 在当前 runner 不可用（bake fs.read 权限拦截 + compose up 子进程报错被吞），改为 compose 驱动；对象存储镜像 minio/minio 已被官方从 Docker Hub 删除（2026-09），换用 pgsty/silo（MinIO 社区维护分支，配置/数据格式零改动兼容）；顺带修复 postgres 缺 POSTGRES_DB=tizhi 导致 migrate 必失败的 bug |
| T1.1 | 验证码登录 | 已验证 | [#10](https://github.com/yueyoue/tizhi-platform/pull/10) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46229097620) | 2026-11-29 | SmsProvider+Mock+AuthProvider.verify(凭证)→userId；60s 频控 + 单日 10 条上限（sms_send_records 落库判定）；identity 多身份解耦（手机号仅存 external_id，非主键）；新表 sms_codes/sms_send_records；e2e 覆盖频控/上限/错码/过期/重放/双 identity/内部 user_id；契约已重生成入库 |
| T1.2 | 会话与令牌 | 已验证 | [#11](https://github.com/yueyoue/tizhi-platform/pull/11) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46231299587) | 2026-11-29 | access（HMAC-SHA256 自签，无第三方依赖，2h）+ refresh（30d，库内只存 SHA-256 哈希）；refresh 轮换（旧 refresh 一次性）+ 设备绑定（deviceId 不符 401）+ 登出撤销（撤销后旧 access 一并失效）；新表 sessions；env 增 AUTH_TOKEN_SECRET（缺省值仅 dev，≥16 位校验）；e2e 覆盖 过期刷新/设备不符/轮换一次性/登出失效/伪造 token；契约（openapi + TS/Kotlin 客户端）已重生成入库 |
| T1.3 | 协议与同意 | 已验证 | [#12](https://github.com/yueyoue/tizhi-platform/pull/12) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46232194422) | 2026-11-29 | 新表 agreement_versions（只增不改，code+version 唯一）+ consent_records（逐用户逐版本留痕，撤回只置 revoked_at 不删）；枚举 AgreementCode（privacy_policy/user_agreement/health_data）；接口 /v1/consents/agreements（公开，首启弹窗）、status、grant、revoke；健康数据与其他协议打包提交 400、版本不匹配 409、同版本重复授权幂等、升版后旧同意记 outdated；HealthConsentGuard 按当前生效版本判定，未单独同意时评测类接口 403（e2e 以测试内探针路由验证，T2.4 接入生产评测路由）；契约已重生成入库 |
| T1.4 | 用户权利 | 已验证 | [#13](https://github.com/yueyoue/tizhi-platform/pull/13) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46232955179) | 2026-11-29 | 新表 deletion_requests（pending→cancelled/completed，冷却截止/撤回/完成时间留痕）；注销冷却期 7 天（COOLING_OFF_DAYS），申请后立即冻结登录（sms/login 过 assertLoginAllowed，403）；冷却期内可用手机号 + 验证码自助撤回（无需会话）；GET /v1/account/export 导出 profile/identities/sessions/consents/deletionRequests，不含 refresh 令牌哈希；purgeDueDeletions 删身份/会话/同意并置 users.deleted_at（T5 定时任务调用）；e2e 覆盖 注销后 403/撤回恢复/验证码错 401/无申请 404/到期清理后旧会话 401；健康与评测域待 T2.4 建表后追加入 sections；契约已重生成入库 |
| T1.5 | RBAC + 审计 | 已验证 | [#14](https://github.com/yueyoue/tizhi-platform/pull/14) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46233632344) | 2026-11-29 | 权限目录落在 `@tizhi/shared/rbac.ts`：7 角色 / 9 资源 / 4 动作，按需求 §6.2 矩阵逐格映射，`can()` 供 api 守卫与后台菜单共用；新表 `admin_assignments`（user_id 唯一 → role，复用手机号登录，后台密码体系随 T4）与 `audit_logs`（actor/role/action/resource/result/method/path/ip/ua/before/after）；DB 触发器禁止 UPDATE/DELETE（actor_id 故意不建外键，避免删用户级联清空审计）；`@RequirePermission` + `RbacGuard` 越权 403 且先写 denied 审计，角色指派成功写 before/after；接口 /v1/admin/{me,roles,audit-logs} 与 PUT /v1/admin/users/:id/role；e2e 覆盖 非管理员 403+审计、运营三处越权各落审计、指派/变更前后值、撤销后失权、审计改删被触发器拒绝；契约已重生成入库 |
| T1.6 | 脱敏 | 已验证 | [#15](https://github.com/yueyoue/tizhi-platform/pull/15) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46234318573) | 2026-11-29 | `apps/api/src/common/masking.ts` 纯函数：maskPhone（前 3 后 4、幂等、过短整体打码）/ maskName（只留姓）/ maskAddress（保留到区/县/镇/乡/街道，无区划关键字退化为前 6 字）/ maskPhoneList，附单测；账号导出 identities 的 phone 身份改脱敏（wxmini 等不脱敏），导出不再回明文；新增 `GET /v1/admin/users`（`user:read`，ops/cs 可读）只返回 userId/脱敏手机号/身份提供方/注册时间/是否注销，RBAC 资源新增 `user`（基础信息域，不含健康内容）；e2e 对两处响应体做 `/1[3-9]\d{9}/` 正则断言无明文手机号，非后台角色 403；姓名/地址字段待 T3 建表后直接接用纯函数，健康字段级脱敏待 T2.4；契约已重生成入库 |
| T2.1 | 量表配置 | 已验证（**占位题库**） | [#16](https://github.com/yueyoue/tizhi-platform/pulls/16) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46235359024) | 2026-11-29 | **题库为 27 道占位题（题干带【占位】前缀、placeholder=true），非 GB/T 46939—2025 真题**，仅用于打通「配置→答题→计分→报告」链路；真题到位后替换 `scale-checksum.ts` 的 `placeholderQuestions()` → 版本升至 1.0.0 → placeholder 置 false，服务与接口代码不改（见 §1 要点）；新表 `scale_versions`（code+version 唯一、checksum 内容指纹、questionCount）/`scale_questions`（seq 锁定、9 体质枚举 dimension、reverse）/`scale_options`（1–5 五级）；只读锁三重：服务无写方法、无写路由、seed 守卫（同版本 checksum 变化即报错要求升版本）；接口 GET /v1/scale/current、/versions、/versions/:version（公开只读）与 /v1/admin/scale/versions[/:version]（system:read）；e2e 覆盖 27 题结构（9 体质×3、9 道反向、5 级选项）、后台写路由全 404 且题库数量不变、运营 403；契约已重生成入库 |
| T2.2 | 计分与判定 | 已验证 | [#17](https://github.com/yueyoue/tizhi-platform/pulls/17) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46251153516) | 2026-11-29 | `packages/shared/src/scoring.ts` 纯函数链路：反向计分（6−值）→ 维度原始分 → 转化分（(原始分−条目数)/(条目数×4)×100，2 位小数）→ 阈值 → 主体质+兼夹，输出结构化结论（如「主体质：气虚质；兼夹倾向：痰湿质（倾向）」）；阈值全部参数化（`DEFAULT_SCORING_CONFIG`：平和质 ≥60 且其余 <30 为「是」、其余 <40 为「基本是」；偏颇 ≥40 为「是」、30–39.99 为「倾向是」）；确定性：并列按维度声明顺序裁决、平和不作兼夹、缺项一律 complete=false + missingSeqs；vitest 覆盖 全1/全5/阈值上下(40 是、35 倾向、25 否)/并列(输入乱序结果不变)/缺项 五类 + A1 重复 10 次一致；9 维度定义收敛到 shared，API 的 scale-checksum 改为复用（单一来源）；**转化分公式与阈值待取得 GB/T 46939—2025 正文后核对，改常量即可，算法与调用方不变** |
| T2.3 | 标签映射配置 | 已验证 | [#18](https://github.com/yueyoue/tizhi-platform/pulls/18) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46252561991) | 2026-11-29 | 部位枚举收敛到 `@tizhi/shared/labels.ts`（11 个 3D 标注部位，取自 §4.1.5 表）+ 中文名 + `MAX_LABELS_PER_BODY_PART=3`；新表 `label_phrases`（封闭短语库，code 唯一）+ `question_label_mappings`（`version_id+question_seq` 唯一、`body_part` 枚举、`phrase_code` 引用库）；`LabelService` 提供按部位分组（部位声明序、组内题序、每部位截断 3 并标 truncated）与单题更新（部位枚举 + 短语库内校验）；接口 GET /v1/scale/labels（公开分组）、GET /v1/admin/scale/labels（system:read）、PUT /v1/admin/scale/questions/:seq/label（system:config，写审计 `scale.label.update` 带 before/after）；seed 为 27 道占位题各建占位短语 + 默认部位（已存在不覆盖）；e2e 覆盖 非枚举部位/库外短语 400、题序 999→404、分组不变量（27 条、≤3、truncated）、写入后公开接口立即生效、运营 403 且 denied 审计按 actorId 隔离断言；契约已重生成入库 |
| T2.4 | 评测会话 API | 已验证 | [#19](https://github.com/yueyoue/tizhi-platform/pulls/19) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46253347721) | 2026-11-29 | 新表 `assessment_sessions`（userId/versionId/status/answers/result/submittedAt，健康数据首次落库）；接口 POST/GET `/v1/assessments`、PUT `/:id/answers`、POST `/:id/submit`、GET `/:id/result`，全部 AccessTokenGuard + HealthConsentGuard（未单独同意 403）、只能访问本人会话（他人 404）；分屏保存按题序合并（非法题序/分值 400、已提交 409）；提交缺项 400 并给出缺失题序，成功后由 shared `scoreScale` 计算并冻结 result；幂等：重复/并发提交返回已存结果不重算（updateMany 条件更新兜底）；账号导出补 `sections.assessments`、注销 purge 清理健康数据；e2e 覆盖 重放一致/缺项 400/分屏合并/已提交 409/他人 404/导出含评测结果；契约已重生成入库 |
| T2.5 | 建议条目库 | 已验证 | [#20](https://github.com/yueyoue/tizhi-platform/pulls/20) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46254643393) | 2026-11-29 | 设计稿 `docs/T2.5-advice-library-design.md`（按推荐默认：白名单只存名称、每分区≤20、suitableDimensions 空=通用）；新表 `food_items`（白名单，code 唯一）/`advice_versions`（checksum + 发布冻结）/`advice_entries`（entryCode/partition/foodCodes/suitableDimensions/sortOrder）；校验 V1–V9：分区枚举、**diet 的 foodCodes 必须非空且全在 `food_items` 内（目录外→400，验收项）**、非 diet 不得带食材、标题 20/正文 200 限额、禁 URL、禁剂量与疗程、entryCode 同版本唯一、已发布版本条目不可改 409；接口公开 `GET /v1/advice/current?dimension=`、`/v1/advice/foods`，后台 `GET /v1/admin/advice/versions[/:version]`（system:read）、`POST versions`/`POST entries`/`PUT entries/:id`/`POST versions/:version/publish`（system:config，均写审计含前后值）；seed 12 个白名单食材 + 0.1.0 占位版本（四分区各 2 条，标注【占位】）；e2e 覆盖 目录外食材 400、四分区顺序与体质过滤、剂量/链接/非法分区 400、发布切版与已发布 409、运营 403、审计；契约已重生成入库 |
| T2.6 | 报告渲染与快照 | 已验证 | [#21](https://github.com/yueyoue/tizhi-platform/pulls/21) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46257163050) | 2026-11-29 | 设计稿 `docs/T2.6-report-render-design.md`（三决策点按推荐默认：HTML 落 DB + 存储抽象 / 映射内容指纹 / 内容区完整、视觉层留 T2.10）；新表 `report_templates`（layout + checksum + 发布冻结，只改版式）与 `report_snapshots`（四版本号 + 结论副本 + HTML，`(assessmentSessionId, templateVersion)` 幂等，DB 触发器**只禁 UPDATE**、DELETE 留给注销清理，会话按字符串关联不建外键以免历史报告随会话消失）；渲染器纯函数强制注入「四加一」（AI 标识/GB/T 46939—2025/非诊断/生成时间/AI 分工），全量 escape、无 script 与外链、除入参时间外无时间依赖，`assertReportInvariants` 渲染后自检；映射按**会话锁定的量表版本**取（不用当前版本，否则历史会话读到新映射）；接口 `POST/GET /v1/assessments/:id/report`（`?format=html` 直出 WebView）、`GET /v1/reports`、`GET /v1/reports/:id`（健康数据同意 + 本人隔离），后台 `GET/POST /v1/admin/report-templates`、`GET /v1/admin/report-templates/:version`、`POST .../:version/publish`（system:config，写审计）；seed 默认模板 v1；导出新增 `reports` 域、注销 purge 清理快照；e2e 覆盖 **A6 旧快照 HTML 逐字不变 + UPDATE 被拒**、四版本号、必填元素、幂等、他人 404、format=html、layout 未知字段 400、版本重复 409；契约已重生成入库 |
| T2.7 | AI 网关 | 已验证 | [#22](https://github.com/yueyoue/tizhi-platform/pulls/22) [#23](https://github.com/yueyoue/tizhi-platform/pulls/23) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46264592353) | 2026-11-29 | 设计稿 `docs/T2.7-ai-gateway-design.md`（三决策点已确认：留痕存 DB 表 / 预置文案放 shared 常量 / fallback 时「AI 标识 + 预置说明」并存）；PR A `16b9d3a` 沉淀 `@tizhi/shared`：`ai.ts` 手写 strict 输出契约 + **V1–V9**（可解析/字段白名单/标记字符/entryCode 白名单与去重/正文 200 字/疗效词/剂量/链接品牌/新增结论）、`primaryRejectReason`、占位符白名单（防作答明细外送）、年龄段、UTF-8 字节上限、围栏剥离；`ai-fallback.ts` 九体质预置解读（代码资产，PR 评审）；三表 `ai_prompt_versions`（checksum + 发布冻结）、`ai_invocations`（append-only 触发器，留痕 6 个月）、`ai_cache_entries`；PR B `cb0af38` 落地 Provider 抽象（Mock 八种故障注入 + openai-compatible 骨架，生产禁 mock）、网关编排（提示词→缓存→3 秒硬超时→三道校验→写缓存/回落，留痕 fail-open 不阻断报告）、后台 7 接口（提示词列表/明细/新建/发布、留痕查询 `audit:read`、健康度、清缓存，写操作均审计）、报告集成（`ai.interpretation` 槽位 + `adviceBodies` 覆盖正文但标题/食材不改写，AI 分工说明按来源切换措辞但恒在，`aiModelVersion`/`promptVersion` 落快照，`conclusion.ai` 记录来源与缓存命中）；缓存键 = 结论指纹 + 建议库版本 + 模板版本 + 提示词版本 + 年龄段（TTL 30 天滑动续期，续存配置缓存后命中的是哪些版本一目了然）；seed 提示词 v1（占位）；导出新增 `aiInvocations` 域、注销 purge 清理留痕；e2e 覆盖正常链路/缓存命中/六种校验失败回落/A10 超时仍出报告/越权 403/审计/健康度/提示词升级后缓存键失效；四轮 CI 修复：Prisma `InputJsonValue` 类型与 `no_prompt` 空引用、非法占位符应 400（原 409）、跨测试文件共享缓存导致「应回落却命中」（改用不同结论指纹隔离）、契约 FILES 的 `src/test` 行 |
| T2.8 | 合规引擎 | 已验证 | [#24](https://github.com/yueyoue/tizhi-platform/pulls/24) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46267793432) | 2026-11-29 | 设计稿 `docs/T2.8-compliance-engine-design.md`（三决策点：词库仍是代码资产、后台只读 / 命中记录只存命中词与文本指纹、不存原文 / 规则按文本类型分场景，不按关键词猜）；`packages/shared/src/compliance.ts` 场景枚举 10 个（商品标题/卖点/详情/标签 + 评价回复/客服 + 内容/建议/报告/AI）、规则 **C1–C9**（疾病证候/疗效承诺/脏腑功效/绝对化/药品对比/剂量/链接导流/体质定位/脚本标记），禁用词与链接、标记正则**直接 import T2.7 `ai.ts`**（不写第二套词表），规则集版本 `2026.11.1` + FNV-1a 指纹随每次校验返回；**剂量 C6 只在 advice/report/ai_output 生效**（商品「每袋 5g / 净含量 300g」放行，已用 e2e 锁定）、**体质 C8 只在商品/评价/客服生效**（报告「以气虚质为主」放行）；新表 `compliance_hit_logs`（append-only 触发器禁 UPDATE，只存命中词 + 原文 sha256 前 32 hex + 长度 + 业务对象，不存原文），一次拦截多命中写多行；接口 `POST /v1/compliance/check`（`compliance:read`，命中即写记录、写失败即抛错）、后台 `GET /v1/admin/compliance/rules`（`compliance:config`）/`hits`/`stats`（`compliance:read`，按场景/规则/业务对象过滤与近 N 日聚合）；e2e 覆盖 10 类场景各命中+放行、剂量/体质场景矩阵、权限矩阵（401/普通用户 403+denied 审计/运营可检查/系统管理员无 compliance:read）、命中日志字段与统计、UPDATE 被拒、非法场景与空文本 400；shared 单测 20 例（本地 vitest 55/55）；契约已重生成入库；**六入口接入（商品/内容/评价/AI/客服）留 T5.1**，词库为确定性拦截（同音/谐音不拦，见设计稿 §8），误判靠命中统计迭代 |
| T2.9 | 安卓答题流程 | 已验证（真机截图待补） | [#25](https://github.com/yueyoue/tizhi-platform/pulls/25) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46269104142) | 2026-11-29 | 原 `AssessmentScreen.kt` 只有 6 题 Mock 列表（无作答/分屏/提交，注释写明流程在 T2.9 落地），本任务补齐：`core:network` 的 `QuestionItem(seq/text/dimension/reversed)`、`AssessmentSession(status/version/answers/isComplete)`、`AssessmentResult`、`SCALE_OPTIONS`（**5 级：没有/很少/有时/经常/总是，无「不确定」**）、`AssessmentApi.saveAnswers`（分屏保存、按题序合并）/`submit`；`MockAssessmentApi` 27 题（9 体质 ×3、9 道反向，保存合并、缺项提交拒绝，对齐 T2.4「缺项 400」）；`feature:assessment` 的 `AssessmentUiState` 纯状态机（**每屏 7 题 → 27 题 = 4 屏 7/7/7/6**、已答进度、本屏未答完不翻页、全部答完才能进确认页、确认页逐屏「返回修改」且答案保留、提交中/失败/已提交）+ Compose 分屏 UI（FilterChip 5 级选项、LinearProgressIndicator、上一屏/下一屏/确认提交）；默认 Mock 用 `remember(api) { api ?: MockAssessmentApi() }` 只建一次（避免重组换实例重开会话）；单测 14 例（flow 10 + mock 4）；**真机截图未补**：本环境无设备/模拟器，APK 见 CI artifact，需装机走完 4 屏提交后回贴截图；真实 HTTP + 登录态接入随 T2.10 WebView 替换实现，UI 不改 |
| T2.10 | 安卓结果页（H5） | 已验证（真机截图待补） | [#26](https://github.com/yueyoue/tizhi-platform/pulls/26) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46270411534) | 2026-11-29 | 按确认方案**扩 T2.6 报告 HTML**，不新建前端、**不新增接口、不改契约**：结果页即 `GET /v1/assessments/:id/report?format=html`，同一渲染器同时服务快照与 WebView（四加一元素只实现一次，历史快照仍逐字不变 A6）；结论卡改 §4.1.8 四分法标题「体质倾向：以 X 为主（基本是），兼夹 Y 倾向」（`tendency` 档显示「倾向」）；新增「我的作答」（§4.1.9 ⑥）——按**会话锁定的量表版本**取题干与选项文案（历史会话不会读到新题库），题序 + 题干 + 选项 + 分值，缺项/非法值跳过，常驻正文；`assertReportInvariants` 增禁 `<details`（合规信息与回看不得折叠），沿用无脚本/无外链/无商品入口；Android 新增 `feature:result` 模块：WebView 容器（骨架屏 + 错误兜底/重试 + 禁 JS + 禁 file/content 访问 + 拦截外跳 + 首请求 Bearer 头）、`ResultUrl` 纯函数（5 例单测）、`result/{sessionId}` 导航与提交成功跳转、`INTERNET` 权限、`API_BASE_URL` BuildConfig（默认 `http://10.0.2.2:3000`）；e2e 断言四分法标题、「我的作答」27 条含「（3 分）」、无 `<details>`、HTML 标签逐条等于 `/v1/scale/labels` 配置文案；**真机/WebView 截图未补**（本环境无设备，APK 见 CI artifact）；**Android 登录态未接**：无 token 时结果页显示「未登录」态（设计稿 §5），端到端渲染待登录接入 |
| T2.11 | 安卓建议页 | 已验证（真机截图待补） | [#27](https://github.com/yueyoue/tizhi-platform/pulls/27) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46271362398) | 2026-11-29 | 需求 §4.1.10 四分区边界落地：`core:network` 新增 `AdviceApi`（与 `GET /v1/advice/current`、`/v1/advice/foods` 同构）+ `MockAdviceApi`（**四分区固定顺序** 饮食/起居/运动/情志，12 个白名单食材；文案只写食材通用名/做法/频次/作息/运动/放松，不出现疗效与剂量）+ `AdviceContentGuard`（纯函数，验收核心：扫描分区名/标题/正文/食材名，拦 **链接、微信/淘宝/京东等平台、¥/价格/购买、品牌/旗舰店、剂量**——「每日 15g 茯苓」拦，「每周数次」「23 点」放行）；`feature:advice` 的 `AdviceScreen` 渲染前先跑守卫，命中即拒绝展示（不静默降级），页头写「不含商品与链接」，底部中性入口「查看食材清单」，与 `FoodListScreen`（仅白名单食材名，无价格/购买入口）**分页切换完成场景分离**；结果页底部新增「查看健康建议」按钮（§4.1.9 ⑤）→ `advice` 路由，`advice/foods` 路由；`settings.gradle` 与 app 依赖接线；单测 12 例（guard 8 + mock 4：四分区顺序/中文名、diet 条目带食材、12 食材 code 唯一、链接/平台/价格/品牌/剂量各命中、允许文案零误杀）；**真机截图未补**（本环境无设备，APK 见 CI artifact）；真实 HTTP + 登录态与 T2.10 同处待接入，`AdviceApi` 实现可直接替换、UI 不改 |
| T2.12 | 后台评测管理 | 已验证 | [#28](https://github.com/yueyoue/tizhi-platform/pulls/28) [#29](https://github.com/yueyoue/tizhi-platform/pulls/29) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46272547715) | 2026-11-29 | 分两轮交付。**A 轮（后端 #28）**：`GET /v1/admin/scale/phrases`（system:read）把 `label_phrases` 全量 code+text 给映射配置页做下拉（写入仍由 `PUT .../questions/:seq/label` 服务端校验「短语必须在库内」，下拉只是交互约束）；`GET /v1/admin/reports?userId=&sessionId=&from=&to=&limit=&offset=`（**health:read**，系统管理员按矩阵对健康数据无权）后台快照检索——列表**不含 HTML**、手机号 `maskPhone` 脱敏、limit 上限 100；`GET /v1/admin/reports/:id` 明细含 HTML（T2.10 起「我的作答」即作答明细）；列表/明细分别写 `report.snapshot.list` / `report.snapshot.read` 审计（§5.1 隐私操作必审计）；新 DTO `AdminReportSnapshotDto/ListDto/DetailDto`、`LabelPhraseDto/ListDto`。**B 轮（前端 #29）**：`apps/admin` 四页——量表只读（版本表 + 抽屉 27 题）、标签映射（部位与标签文字**都只能下拉**，保存走 PUT）、建议库（版本表 + 条目明细 + draft 发布二次确认）、报告快照检索（用户/会话/时间区间/条数 + 服务端分页，明细用 `sandbox=""` iframe 渲染 HTML）；菜单改四个子项。e2e `admin-reports.e2e-spec.ts` 覆盖：按 userId/sessionId 命中、列表无 html、手机号掩码且响应无明文、时间窗（未来/过去各 0）、`limit=0`/非法时间 400、客服可读明细且 HTML 含四分法与作答回看、合规审核/普通用户 403、未登录 401、短语库 system_admin 200 / 运营 403、读审计落库；契约已重生成入库（artifact 15314398484）。**遗留**：后台登录页仍为占位（localStorage 令牌接入未做），映射下拉的部位选项取自映射分组（11 部位已 seed 全量）；建议库新建/编辑条目仍走 T2.5 接口，本页只做浏览与发布 |
| T3.1 | 商品与 SKU | 已验证 | [#30](https://github.com/yueyoue/tizhi-platform/pull/30) [#31](https://github.com/yueyoue/tizhi-platform/pull/31) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46341128507) | 2026-11-30 | **A 轮（后端 #30）**：products（货号唯一/状态机）+ product_skus（`@@unique([productId, spec])`、价格整数分）；`/v1/admin/products*` 列表/详情/增删改 + SKU 增删改 + 图片上传/删除（product:read/write）；S5 文案四场景过合规引擎命中即拒并留痕；S6 图片魔数校验+类型白名单+5MB+私有桶签名 URL（24h）；S1 价格服务端唯一写入口；写操作全量审计；上架需至少一个启用 SKU、在售需先下架再删；新依赖 minio（silo 同镜像进 CI）；e2e 332 行覆盖 CRUD 全流程/SKU 唯一 409/合规命中/图片安全/越权审计；契约已重生成入库。**B 轮（后台 UI #31）**：`apps/admin` 商品管理两页 + 请求层——列表（状态/关键字过滤、服务端分页、SKU 数与价格区间、删除二次确认）、编辑（货号/标题/卖点/详情/状态 + 12 项白名单属性 + 图片上传删除 + SKU 矩阵增改删）；表单以「元」录入、提交前换算整数分（S1），图片前端预检 JPEG/PNG/WebP + ≤5MB（S6，服务端仍做魔数校验），合规命中把接口原文（含命中词与规则名）回显到页面（S5），SKU 唯一性由库级唯一键兜底、409 原样提示；路由 `/products`、`/products/new`、`/products/:id` 替换占位页；CI run 46341128507（quality + web 绿）。**遗留**：后台登录页仍为占位（localStorage 令牌未接，承 T2.12 遗留，随 T4 后台账号体系处理）；图片上传为 Base64 一次性提交，5MB 上限下可用。修复遗留：契约 FILES 漂移（已存在即跳过的测试桩不登记）已对齐 |
| T3.2 | 分类与属性标签 | 已验证 | [#32](https://github.com/yueyoue/tizhi-platform/pull/32) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46343203798) | 2026-11-30 | **分类**：`product_categories` 树（parent_id 自关联 onDelete SetNull、禁止挂到自己的子孙下、有子分类或商品占用时删除 409）+ 后台树表（新增子类/编辑/删除/排序/启用）；`products.category_id` 可空，删除分类置空。**标签库**：`product_tags` 的 `type` 为 7 值枚举（品类/成分/规格/工艺/口味/食用场景/适用年龄段），`@@unique([type, name])` + 编码唯一；`product_tag_links` 以 `@@id([productId, tagId])` 去重，标签由平台运营维护（仅 product:read/write），无供货商写入口。**S5/A4**：分类名与标签名写入即过合规引擎 `product_tag` 场景，命中即拒并落 `compliance_hit_logs`；验收「祛湿」被拒（C3 脏腑功能/养生功效），分类名「祛湿专区」同样被拒。**商品挂标**：`PUT /v1/admin/products/:id/taxonomy` 事务内整体替换标签、分类可置空；商品出参新增 categoryId/categoryName/tags。**审计**：product_category.create/update/delete、product_tag.create/update/delete、product.taxonomy.update 全量留痕。**后台**：新增「分类与标签」页（分类树 + 标签库），商品编辑页新增分类单选 + 标签多选并单独保存。**e2e**：分类树/防环、标签 7 类与类型越界 400、编码与同类型重名 409、占用删除 409、挂标与清空、非法 id 400、越权 403、审计齐全，全绿（`admin-catalog.e2e-spec.ts`）。**契约**：openapi + ts + kotlin 重生成（kotlin FILES 按仓库口径剔除 src/test 行）。**迁移**：20261130120000_catalog。CI run 46343203798（api/contract/web/quality/android + ci-ok 全绿）。**遗留**：前台商城分类页与标签筛选随 T3.3 购物车一起接；分类深度未做层级上限（当前两三级够用）；后台登录仍为占位（承 T2.12，随 T4）。**流程**：首版曾误直推 main（eeb4f45），已 revert（8b9291a）回基线，按 SOP 由 PR #32 重新落地 |
| T3.3 | 购物车 | 已验证 | [#33](https://github.com/yueyoue/tizhi-platform/pull/33) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46344338559) | 2026-11-30 | **模型**：`cart_items`（`@@unique([userId, skuId])`、数量 1–99、用户/SKU 级联删除），迁移 20261130130000_cart。**接口**：`GET /v1/cart`、`POST /v1/cart/items`（同 SKU 合并累加，校验在售/启用/库存，超库存或超 99 报 400）、`PUT/DELETE /v1/cart/items/:id`、`DELETE /v1/cart/invalid`；全部登录态 + 本人作用域，他人条目 404（不泄露存在性）。**失效处理**：读时判定不落库，四类原因 `product_not_on_sale` / `sku_disabled` / `out_of_stock` / `insufficient_stock`；商品恢复上架、SKU 恢复启用后条目自动回到有效，不静默删用户数据（验收「下架商品自动标记失效」已覆盖）。**S1**：请求体价格字段被 schema 丢弃，单价一律取 `sku.priceCents`，汇总只计有效项（`totalQuantity` / `totalAmountCents`）。**e2e**：`cart.e2e-spec.ts` 8 组——未登录 401、加购合并与篡改价格被忽略、库存/停用/无货/不存在校验、改量 1–99 与超库存标记、下架失效与恢复、失效原因细分、越权 404、清理失效——全绿。**契约**：openapi + ts（新增 `CartApi`）+ kotlin（`CartApi` 与 4 个 DTO，FILES 剔 src/test）重生成。CI run 46344338559（quality/web/android/contract/api + ci-ok 全绿）。**遗留**：下单时二次校验库存与锁库存属 T3.4；安卓商城 UI（购物车页）属 T3.11，本任务只交付服务端能力 |
| T3.4 | 订单与状态机 | 已验证 | [#34](https://github.com/yueyoue/tizhi-platform/pull/34) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46424733239) | 2026-11-30 | **模型**：`orders`（`order_no` 唯一、`@@unique([userId, idempotencyKey])` 防重复下单、收货信息快照、四个状态时间戳） + `order_items`（标题/规格/单价/数量/小计全为下单快照；productId/skuId 只存字符串不建外键，订单保存 ≥3 年）+ `OrderStatus` 五态；迁移 20261130140000_orders。**接口**：用户端 `POST /v1/orders/preview`（items 省略取购物车）、`POST /v1/orders`、`GET /v1/orders`（状态+分页）、`GET /v1/orders/:id`、`POST /v1/orders/:id/cancel`（仅待支付）、`POST /v1/orders/:id/confirm`（仅已发货）；后台 `POST /v1/admin/orders/:id/status`（order:write + 审计，供 T3.5 支付回调 / T3.7 发货 / T3.12 后台复用）。**状态机**：待支付→已支付/已取消、已支付→已发货、已发货→已完成，终态不可流转；所有流转用 `updateMany(where 原状态)` 条件更新，非法跳转 409；已支付订单取消必须走退款（T3.8），此层不开口子。**S1**：请求体价格字段被 schema 丢弃，金额只用 `sku.priceCents × quantity` 重算；**S3**：幂等键同用户唯一 + 事务内条件扣库存（`stock >= qty`）防重复下单与超卖；**S4**：owner 不符先写 `order.read`/`order.cancel` denied 审计再 403。**验收**：快照不随改价（改价 3900→9900、改名后订单仍 3900/原标题/总额 7800）；非法跳转被拒（待支付确认收货、已取消再取消、后台 待支付→已完成、已支付→已支付、已完成→已发货）；幂等同键回同一单且库存只扣一次；超卖 409 不建单；取消回补库存 8→10；状态闭环 pending→paid→shipped→completed；越权两条 denied 审计。**e2e**：`orders.e2e-spec.ts` 11 组全绿。**契约**：`OrdersApi` + 6 个 DTO 重生成（FILES 剔 6 行 src/test）。CI run 46424733239（ci #168，api/contract/quality/web/android + ci-ok 全绿）。**附带修复**：`ai-gateway` 缓存命中用例对并发发布模板的版式主题做归一（`report.e2e-spec` 会并发发布 warm 模板，原断言直接比 HTML 存在跨用例竞态）。**遗留**：收货地址簿未建（收货信息随订单快照落库，地址簿独立后续补）；支付 T3.5、发货单 T3.7 待接 |
| T3.5 | 支付适配层 | 已验证 | [#35](https://github.com/yueyoue/tizhi-platform/pull/35) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46426435953) | 2026-11-30 | **模型**：`payments`（`payment_no` 唯一、orderId/userId、channel=wechat/alipay/mock、`trade_type=APP/JSAPI`、openId、金额分、三态 pending/succeeded/failed/closed、providerTradeNo、payParams、失败原因、支付/关单时间戳），迁移 20261130150000_payments；同一订单可多次尝试、成功一次即推进订单。**抽象**：`PaymentProvider`（createPayment/queryPayment/closePayment）+ 注入令牌 `PAYMENT_PROVIDER` + 环境工厂；`MockPaymentProvider` 返回 `MOCK-<paymentNo>` 与可预期调起参数；`WechatPayProvider` 骨架做配置校验、tradeType 分支与 JSAPI 缺 openid 报错，**不发送伪造请求**（真实签名/下单随 T3.6 回调联调）。**配置（S8）**：`PAYMENT_PROVIDER=mock|wechat` 默认 mock；`WECHAT_APPID/WECHAT_MCHID/WECHAT_API_V3_KEY/WECHAT_CERT_PEM` 只经环境注入，`.env.example` 仅注释样例；启动期校验「生产禁 mock」「wechat 必须配齐三项」。**接口**：`POST /v1/payments`（金额只取订单；同订单 pending 支付单幂等返回）、`GET /v1/payments/:id`（owner，他人 403 + denied 审计）、`POST /v1/payments/:id/mock-result`（仅 mock 通道：success 推进订单已支付，fail 保留待支付可重试）。**验收**：三态可测（pending→succeeded/failed；成功同时写订单 paid+paidAt，重复成功 409；失败后订单仍待支付，可重新发起）；JSAPI 缺 openId 400（message 含 openId）、带 openId 201；S1 金额篡改被忽略（请求带 amountCents:1 仍为订单 7800）；同一订单发起幂等；已支付订单再发起 409；越权 create/read 两条 denied 审计。**e2e**：`payments.e2e-spec.ts` 8 组全绿。**契约**：`PaymentsApi` + `PaymentDto` 重生成（FILES 剔 2 行 src/test）。CI run 46426435953（ci #172，api/contract/quality/web/android + ci-ok 全绿）。**遗留**：微信真实下单/验签/回调属 T3.6 与真实联调；支付宝一期未接；Mock 结果接口仅 mock 通道开放（生产禁 mock） |
| T3.6 | 支付回调与对账 | 已验证 | [#36](https://github.com/yueyoue/tizhi-platform/pull/36) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46428425056) | 2026-11-30 | **回调日志**：`payment_callback_logs`（source=wechat/mock、paymentNo、providerTradeNo、原始报文截断 8KB、验签结果、result=applied/duplicate/rejected/error、原因、金额），迁移 20261130160000_payment_callbacks；UPDATE 由触发器禁止（append-only，DELETE 留给清理）。**验签（S2）**：`WechatCallbackVerifier` 纯 node:crypto 实现——签名串 `timestamp
nonce
body
` + RSA-SHA256（平台证书或 PEM 公钥）、时间戳容忍窗口默认 300s（WECHAT_CALLBACK_TOLERANCE_SECONDS 防重放）、`resource` AEAD_AES_256_GCM 解密（APIv3 密钥 32 字节，末 16 字节 authTag）；单测用运行期生成的 RSA 密钥对 + AES-GCM 覆盖合法/篡改/过期/短密钥。**公开回调**：`POST /v1/payments/callback/wechat`（mock 通道 400、缺证书 503、验签失败 401、金额不一致 400、未知单 404、非 SUCCESS 事件记 rejected 后回 200）、`POST /v1/payments/callback/mock`（仅 mock 通道）；`app.ts` 仅在 `/payments/callback/` 路径保留 rawBody 供验签。**幂等（验收硬条件）**：已 succeeded/failed 的重复回调只写 `duplicate` 日志并回 `{code:SUCCESS}`，支付单/订单/paidAt 不变；并发首回调用 `updateMany(where 原状态)` 条件更新，落败方回查后按 duplicate 处理。**日对账**：`PaymentReconcileService` 按 Asia/Shanghai 日窗取 pending/succeeded，Mock 通道明确 `skipped:true` 并给原因（不误报），真实通道逐笔 `queryPayment` 输出 mismatches/errors；后台 `POST /v1/admin/payments/reconcile`（finance:read + 审计 `payment.reconcile`）；脚本 `apps/api/scripts/payment-reconcile.ts`（`pnpm --filter api reconcile:payments [YYYY-MM-DD]`，有差异退出码 1）。**e2e**：`payment-callback.e2e-spec.ts` 8 组（重复回调状态/paidAt 不变、失败回调、金额不一致、未知单、mock 拒微信回调、对账 401/403/200 + 审计）全绿。**契约**：回调与对账 DTO 重生成（FILES 剔 4 行 src/test）。CI run 46428425056（ci #176，api/contract/quality/web/android + ci-ok 全绿）。**遗留**：真实微信回调需平台证书与商户号，联调时用真实报文回归；重试由微信侧驱动，本地不做定时重试队列 |
| T3.7 | 发货与物流 | 已验证 | [#37](https://github.com/yueyoue/tizhi-platform/pull/37) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46430991956) | 2026-11-30 | **模型**：`shipments`（`shipment_no` 唯一、`order_id` 唯一＝单商户整单发货一单一条、carrier/carrierName/trackingNo、状态 shipped/in_transit/delivered/returned、shippedAt/deliveredAt、`@@unique([carrier, trackingNo])`），迁移 20261130170000_shipments；`Order.shipments` 关系级联。**物流抽象**：`LogisticsProvider.track` 返回状态 + 事件流，注入令牌 `LOGISTICS_PROVIDER`；`MockLogisticsProvider` 返回确定性事件（揽收→发出→运输中，状态 in_transit），不发外部请求；真实快递查询留接口（替换绑定即可）。**接口**：后台 `POST /v1/admin/orders/:id/ship`（order:write；仅 paid→shipped；发货单创建与订单推进同事务，条件更新失败即回滚；写 `shipment.create` 审计）、`GET /v1/admin/orders/:id/shipments`（order:read）；用户 `GET /v1/orders/:id/logistics`（本人 200，状态+事件流；他人 403 + `shipment.read` denied 审计；未发货 404）。**验收**：发货 201 → 订单变 shipped + shippedAt、后台按订单查到发货单且物流号一致；待支付发货 409；重复发货 409；同承运商重复单号 409 且失败事务回滚（订单仍 paid）；用户查物流本人可查/他人 403/未发货 404；未登录 401、无 order:write 403。**e2e**：`shipments.e2e-spec.ts` 7 组全绿。**契约**：发货/发货单/物流 DTO 重生成（FILES 剔 4 行 src/test）。CI run 46430991956（ci #180，api/contract/quality/web/android + ci-ok 全绿）。**遗留**：真实物流通道需供应商账号与单号规则，接好后替换 LOGISTICS_PROVIDER；拆单/多包裹不在本期 |
| T3.8 | 售后与退款 | 已验证 | [#38](https://github.com/yueyoue/tizhi-platform/pull/38) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46432972828) | 2026-11-30 | **状态机**：`OrderStatus` 追加 refunding/refunded；paid/shipped/completed → refunding，refunding → refunded（全额）或回退 paid/shipped/completed（拒绝/部分退完成）；既有非法跳转断言不受影响。**模型**：`after_sales`（after_sale_no 唯一、type=refund_only/return_refund、状态 applied/approved/refunding/refunded/rejected、amountCents、明细快照、fromStatus、拒绝/失败原因、审核与退款时间）+ `orders.refunded_amount_cents` + `order_items.refunded_quantity`；迁移 20261130180000_after_sales。**退款通道**：`PaymentProvider.refund` 新增；Mock 返回 `MOCKREF-<paymentNo>-<amount>`，微信骨架 assertConfigured 后报「退款待联调（T3.8）」。**接口**：用户 `POST /v1/orders/:id/after-sales`（本人订单；按订单项数量、服务端算金额；completed 需 7 天内；单订单只允许一个进行中售后）、`GET /v1/orders/:id/after-sales`（他人 403 + denied 审计）；后台 `POST /v1/admin/after-sales/:id/review`（order:write；approve 触发退款，reject 需原因并回退订单状态；写审计）。**金额与库存（S1）**：金额 = Σ(order_items.unit_price_cents × 数量)，请求体金额被 schema 丢弃；双重上限（订单项可退数量 + 订单累计退款 ≤ 实付）；库存仅在 return_refund 回滚，refund_only 不动库存；退款成功与订单金额/状态、订单项累计、库存回滚同事务，售后状态条件更新防并发重复退款。**验收**：部分退 1/2 件 → 金额 3900、订单回 completed、refundedQuantity=1、库存 8→9；再退剩余 → 累计 7800、订单 refunded、库存 10；仅退款不回滚库存；7 天外申请 409；拒绝后订单回 shipped、金额 0；重复申请 409；越权申请/查询两条 denied 审计；未登录 401、无 order:write 审核 403。**e2e**：`after-sales.e2e-spec.ts` 9 组全绿。**契约**：AfterSale 三 DTO + 订单退款字段重生成（FILES 剔 3 行 src/test）。CI run 46432972828（ci #184，api/contract/quality/web/android + ci-ok 全绿）。**遗留**：微信真实退款需商户证书联调；售后凭证/退货物流不在本期；退款对账可复用 T3.6 框架 |
| T3.9 | 电子发票 | 已验证 | [#48](https://github.com/yueyoue/tizhi-platform/pull/48) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/47247287979) | 2026-12-04 | 需求 §4.3.4「平台开具电子发票，下单时可申请」。**模型**：`invoices`（`invoice_no` 唯一、`order_id` 唯一＝一单一票；抬头类型 personal/company、税号、邮箱、手机、金额分、状态 applied/issuing/issued/failed/cancelled、通道/回执号/下载链接/失败原因）；迁移 `20261204090000_invoices`。**开票抽象**：`InvoiceProvider`（Mock 回执 `MOCKINV-<invoiceNo>`；external 骨架只做配置校验、不发伪造请求）；env `INVOICE_PROVIDER=mock|external`（默认 mock，生产禁 mock，external 需 `INVOICE_API_KEY`，S8），`.env.example` 只留注释。**接口**：`POST /v1/orders/:id/invoice` 申请、`GET /v1/orders/:id/invoice` 查状态，均 AccessTokenGuard + 本人订单隔离（他人 403 + `invoice.apply`/`invoice.read` denied 审计，未登录 401，未申请 404）。**幂等**：同订单同抬头/税号/邮箱/手机/金额重复申请返回原票；参数不同 409；并发由 `order_id` 唯一键兜底；失败票同参数重试沿用原单号，不新建行。**S1**：开票金额 = 订单实付 − 累计退款，请求体金额字段被 schema 丢弃。**校验**：企业抬头缺税号 400、个人抬头带税号 400、非法邮箱/手机 400；待支付/已取消/退款中/已退款订单 409。**e2e** `invoice.e2e-spec.ts` 7 组（401/申请成功与金额/幂等与冲突/状态查询与越权审计/抬头校验/企业票/不可开票状态）全绿。**契约**：`OrdersApi` 新增两接口 + `InvoiceDto`（TS/Kotlin/openapi 重生成入库，kotlin FILES 剔 1 行 src/test）。**CI**：首轮 47246880893 api/quality 绿、contract 红（产物未入库）→ artifact 15793887517 回填；第二轮 47247287979 changes/api/quality/contract/web/android/ci-ok 全绿。**遗留**：真实发票服务商接口与红冲/下载待联调；APP 端发票入口未做（后端能力已就绪） |
| T3.10 | 评价 | 已验证 | [#49](https://github.com/yueyoue/tizhi-platform/pull/49) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/47249073455) | 2026-12-04 | 需求 §4.3.5「仅购买用户可评价 + 词库校验 + 商家回复」。**模型**：`reviews`（`review_no` 唯一、`@@unique([orderId, productId])` 一单一商品一评、标题/评分/正文/回复/隐藏标记），迁移 `20261204100000_reviews`；商品标题取订单项快照，不随商品改名改价。**购买校验**：仅订单本人 + 已发货/已完成 + 订单项含该商品且未全退可评价；他人订单 403 + `review.apply` denied 审计，待支付/取消/退款中 409，未购商品 400，重复评价 409（唯一键兜底并发）。**合规（S5）**：正文与商家回复都走 T2.8 引擎 `review_reply` 场景，命中即拒并写 `compliance_hit_logs`（正文 `subjectId=orderId`、回复 `subjectId=reviewId`，含 C3 功效词）；无需另建词表。**接口**：`POST /v1/reviews`（登录）、`GET /v1/products/:id/reviews`（公开只读、隐藏项不展示、不返回 userId）、`GET /v1/admin/reviews`（order:read，按商品/用户/隐藏筛选）、`POST /v1/admin/reviews/:id/reply`、`POST /v1/admin/reviews/:id/hidden`（order:write + 审计，均返回 200）。**e2e** `reviews.e2e-spec.ts` 9 组（401/购买成功/公开列表/越权与状态校验/重复评价/功效词拦截与留痕/后台 RBAC/回复合规/隐藏）全绿。**契约**：openapi + ts + kotlin 重生成入库（`ReviewsApi`/`ProductsApi`/`ReviewDto`/`ReviewListDto`，kotlin FILES 剔 src/test 行）。**CI**：首轮 47248625647 api 红（后台 POST 默认 201，测试期望 200）+ contract 红（产物未入库）→ 补 `@HttpCode(200)` 并从 artifact 15793104218 回填；第二轮 47249073455 changes/api/quality/contract/web/android/ci-ok 全绿。**遗留**：安卓端评价入口/星级组件未做（后端能力已就绪）；前台评价只读接口已给，T4 内容页可复用 |
| T3.11 | 安卓商城 UI | 已验证 | [#39](https://github.com/yueyoue/tizhi-platform/pull/39) [#40](https://github.com/yueyoue/tizhi-platform/pull/40) [#41](https://github.com/yueyoue/tizhi-platform/pull/41) [#42](https://github.com/yueyoue/tizhi-platform/pull/42) [#43](https://github.com/yueyoue/tizhi-platform/pull/43) [#44](https://github.com/yueyoue/tizhi-platform/pull/44) [#47](https://github.com/yueyoue/tizhi-platform/pull/47) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46436086999) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46546683151) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46437912067) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46441487514) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46443595379) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46446265720) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/46448815428) | 2026-11-30 | **A 轮（后端前置）已完成**：前台商品浏览接口 `GET /v1/products`（仅 on_sale 且有启用 SKU；分类/标签/关键字筛选、分页）、`GET /v1/products/:id`（草稿/下架/无可售 SKU 一律 404）、`GET /v1/categories`、`GET /v1/tags`（仅启用项）；列表价格取启用 SKU 区间、图片只给私有桶签名 URL；公开只读；e2e `storefront.e2e-spec.ts` 5 组全绿；契约 `StorefrontApi` 已回填。**B 轮（安卓 UI）进行中**：演示账号直达已就绪（#40 `POST /v1/auth/demo-login`，`DEMO_LOGIN_ENABLED` 门控、生产禁开，免短信换 token，同号幂等）；待做：真机逐页截图（需实体设备）与 P1 加分项。**D3（安卓真实网络与商城列表）已完成**（PR #41，squash `07e3cee`）：`core/network` 新增 `ApiHttp`（HttpURLConnection，统一 `x-client`/Bearer，错误体→`ApiException`）、`HttpAuthApi`（演示登录）、`HttpStorefrontApi`（列表/详情/分类）、`HttpJson`/`StoreQuery`（纯函数）；JSON 用 kotlinx-serialization-json 运行时解析 JsonElement，不引编译器插件；纯函数单测 3 组（列表/详情/分类解析、中文关键词查询串、令牌解析）由 `testDebugUnitTest` 执行。`feature:store` 新模块：商城列表（分页/加载更多/错误重试/空态）+ 商品详情（规格选择、参数、标签、说明；加购按钮占位到 D4）。APP：进入即演示账号登录（SharedPreferences 存令牌与设备号，失败给原因与重试）、商城为首页、底部导航 商城/评测/我的、结果页 H5 带真实 token；清单允许明文 HTTP（演示期内网服务端，生产切 HTTPS 后移除）。android job（ktlint/detekt/`assembleDebug`/`testDebugUnitTest`）与 ci-ok 全绿。**D4（购物车/结算/Mock 支付）已完成**（PR #42，squash `019a717`）：`core/network` 新增 `CartApi`/`OrderApi`/`PaymentApi` 与 `CartJson`/`OrderJson`/`PaymentJson`、`CartBody`/`OrderBody`/`PaymentBody`（下单体无任何金额字段、支付只传 orderId+tradeType、幂等键由客户端 UUID 生成），`ApiHttp` 补 PUT/DELETE；单测 3 组覆盖购物车解析（失效标记/汇总）、订单预览与快照、下单与支付 body 口径。`feature:checkout` 新模块：购物车页（失效提示+一键清理、改量/删除、合计、失效禁止结算）、结算页（`orders/preview`→手填收货信息→`orders`→`payments`）、支付结果页（Mock 成功/失败、失败后重新支付）；商品详情「加入购物车」接真实接口并可跳购物车，底部导航 商城/购物车/评测/我的。android job（ktlint/detekt/`assembleDebug`/`testDebugUnitTest`）与 ci-ok 全绿。**D5（订单列表/详情/物流）已完成**（PR #43，squash `5fcf142`）：`core/network` 的 `Order` 补 `refundedAmountCents`/`remark`/`shippedAt`/`completedAt`/`cancelledAt`，新增 `LogisticsApi`（`GET /v1/orders/:id/logistics`）；`HttpJson` 增无分支取值 helper，订单解析拆分以过复杂度门禁；单测覆盖物流解析（事件/空 location/状态回退）与路径。`feature:orders` 新模块：订单列表（状态筛选/分页/空态/错误重试）、详情（条目/收货快照/金额/时间、待支付→去支付+取消、已发货→确认收货、物流段含事件；未发货 404 落成提示而非报错）。支付成功页新增「查看订单」，我的页新增「我的订单」入口，路由 `orders`/`orders/{orderId}`；动作成功后以服务端返回订单覆盖本地，客户端不推断状态、不重算金额。android job（ktlint/detekt/`assembleDebug`/`testDebugUnitTest`）与 ci-ok 全绿。**D6（演示数据与出包）已完成（真机截图待设备）**（PR #44，squash `25f6e9f`）：`prisma/seed/demo-catalog.ts` 新增 2 分类/6 标签/3 商品/4 SKU，全部 upsert 幂等（商品按 code、SKU 按 `productId+spec`，已存在 SKU 不覆盖改价与库存）；文案仅客观食品信息且属性键限定 12 键白名单，`imageKeys` 留空不塞假图；新增 `demo-catalog.spec.ts` 5 组断言（SKU 合法性、引用解析、属性白名单、功效词兜底、编码唯一）。**关键坑**：CI api job 在 e2e 前跑 `db:seed` 且同库，演示目录默认落库会打穿 `storefront` 的 `total=1` 断言并与 `admin-catalog` 撞 `(type,name)`，故改为 `SEED_DEMO_CATALOG=true` 显式开关（默认不写）。Android `API_BASE_URL` 支持 `-PapiBaseUrl` 覆盖，真机不改代码；`app-debug` APK 已从 CI artifact 取出（约 10.2MB，v2/v3 签名，minSdk 26 无 v1 属正常）。android/api/contract/quality/ci-ok 全绿。**演示部署（飞牛 NAS）已完成**：`192.168.31.190` 上 `postgres:16 + api`（宿主 `3366`→容器 3000，`restart: unless-stopped`，node fetch 健康检查），seed 写 3 商品/4 SKU；`/v1/health`、`/v1/products`（total=3）、`demo-login`、带 token `/v1/cart` 均 200。部署模板 `ops/docker-compose.demo.yml` 与 `docs/DEPLOY-DEMO.md` 已合入，CI 增 `workflow_dispatch` 入参 `api_base_url`（PR #45，squash `7fc910e`，CI 46456929703）。APK 按 `api_base_url=http://192.168.31.190:3366` 出包（dispatch run 46457784719），并在 `classes9.dex` 核验含该地址、不含默认 `10.0.2.2`。**UI v2 已落地（PR [#46](https://github.com/yueyoue/tizhi-platform/pull/46)，squash `730d9f8`）**：A2 配色（#F3F6F1/#2E6B50/#E9F1E7）、五栏导航（首页/知识/养生顾问居中凸起/商城/我的）、首页（节气 hero WebP、体质状态卡、四快捷入口、今日建议、精选知识、商城精选走真实 `/v1/products`）、知识列表+详情（本地静态内容 + 非诊疗声明）、养生顾问（顾问问候→演示答题→小人结果页：主诉/环绕标签/指标卡/九维分值/建议）、我的换皮；三张概念图转 WebP 约 139KB 入 `drawable-nodpi`；D4/D5 购物车/结算/支付/订单/物流路由与逻辑保留。评估仍为 Mock 接口，九维为演示值，「完整报告」在真实评测接入前置灰。android job（run 46467473639）全绿；外网 APK 按 `api_base_url=http://j.tthsdd.top:3366` 出包（run 46467900665，10,489,716 B，`classes9.dex` 含该地址）。**UI v3 薄荷绿已合入**（PR [#47](https://github.com/yueyoue/tizhi-platform/pull/47)，squash `58bd2f9`，ci run 46546683151 / 出包 46546998711 全绿）：设计系统换薄荷绿（#2C5F4F/#F6FBF9），新增时辰表盘、健康状态横幅、评分条、进度圆环与今日计划页，底部导航由五栏居中凸起改为四 tab；顾问问卷/结果页、知识页、商城页换肤；图片落 `res/drawable-nodpi`（`health_status.webp` 401×132 高密度屏会发虚，后续换 2x/3x 原图）。**真机验收已完成（2026-12-09）**：用户实体手机（192.168.31.112）走通下单闭环（Mock 支付），9 张截图归档 `docs/screenshots/T3.11/A1–A9.jpg`（首页→商城列表→详情双规格→购物车→确认订单→支付页→支付成功→订单详情）。先前登录超时系装了默认出包（`10.0.2.2:3000` 仅模拟器可达），改用 dispatch 出包指向 `192.168.31.190:3366`（run 48206378536）并核验 dex 地址后通过。**遗留**：售后仅「取消订单/确认收货」无独立退款页；评测九维为演示值；`health_status.webp` 高密度屏发虚待换 2x/3x 原图。 e2e 并行串扰修复见 PR #55（ci run 48208416872，43 套件/271 用例全绿）。 |
| T3.12 | 后台订单管理 | 已验证 | [#50](https://github.com/yueyoue/tizhi-platform/pull/50) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/47250363903) | 2026-12-04 | 需求 §5.2「状态与操作一一对应」。**后端补查询**：`GET /v1/admin/orders`（状态 + 订单号/收货人/手机号关键字 + 分页）、`GET /v1/admin/orders/:id`、`GET /v1/admin/after-sales`（状态/类型/supplier 无关的 orderId 筛选 + 分页），均 `order:read`；既有 `POST /v1/admin/orders/:id/status`、`POST /v1/admin/orders/:id/ship`、`POST /v1/admin/after-sales/:id/review` 复用为操作入口。**后台 UI**：订单列表（服务端分页/筛选）、订单详情（条目快照/金额/收货快照/发货记录/售后）、发货弹窗（承运商/物流单号）、确认收货按钮、独立售后处理页（状态/类型筛选、通过/拒绝填原因）；侧栏「订单」由占位页改为订单列表 + 售后处理，前端不重算金额、不推断状态。**状态对应**：仅 paid 可发货且发货单与订单推进同事务、重复发货 409；shipped 才能确认收货；非法跳转 409；售后 approve 触发退款并同步退款金额/订单状态，reject 需原因并回退，均写审计。**e2e** `admin-orders.e2e-spec.ts` 6 组（401/越权审计/列表筛选分页/详情快照/发货与重复发货/非法跳转与售后审核）全绿。**契约**：openapi + ts + kotlin 重生成入库（AdminApi 新增 3 个查询端点）。**CI**：首轮 47249877966 api 红（共享库订单总数受并行套件影响、审计 findFirst 命中他例；另发现 T3.10 评价 e2e 手机号与发票 e2e 冲突致其 401）+ contract 红（产物未入库）→ 测试按唯一订单前缀过滤、审计按 resourceId 过滤、评价 e2e 换独立手机号并从 artifact 15797496407 回填；第二轮 47250363903 changes/api/quality/contract/web/android/ci-ok 全绿。**遗留**：商家回复/评价管理未进后台（T3.10 接口已就绪，UI 可后续接）；真实物流/退款通道仍待联调 |
| T3.13 | 供货商域 | 已验证 | [#51](https://github.com/yueyoue/tizhi-platform/pull/51) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/47251611386) | 2026-12-04 | 需求 §5.2「供货商只供货、不接触消费者信息」+ S7 越权断言。**模型**：`suppliers`（档案与后台账号 `userId` 一对一，unique）、`supply_products`（供货价/可供库存/资质 keys，`@@unique([supplierId, productId])`）、`supply_orders`（供货价与商品标题快照、状态 created/shipped/completed）、`settlements`（周期唯一、金额服务端汇总），迁移 `20261204110000_supplier`；四表**不含消费者 user_id / 手机号 / 收货地址**。**self 域**：`/v1/supplier/profile|products|orders|settlements` + 商品/供货单详情与发货；`SupplyService.self()` 按登录账号绑定档案过滤，跨供货商读取 403 + `supply_product.read`/`supply_order.read` denied 审计。**平台域**：`POST /v1/admin/supply/products/:id/review`（product:write）、`POST /v1/admin/supply/orders`（order:write）、`POST /v1/admin/supply/orders/:id/complete`、`POST /v1/admin/supply/settlements`（finance:write），权限沿用 §6.2 不扩权。**S1**：采购金额＝供货价快照×数量，扣库存用条件更新防超卖；结算金额＝周期内已完成供货单汇总−扣减，请求体 amount 字段被 schema 丢弃，重复周期 409。**e2e** `supply.e2e-spec.ts` 7 组（401/普通用户 403/提交与服务端定价/跨供货商越权审计/审核与采购与库存/**响应无手机号地址 userId**/发货完成与结算幂等）全绿。**契约**：openapi + ts + kotlin 重生成（`SupplierApi` 与 6 个 DTO，kotlin FILES 剔 src/test 行）。**CI**：首轮 47251089798 quality 红（e2e 未使用变量）、api 红（POST 默认 201）+ contract 红（产物未入库）→ POST 统一 `@HttpCode(200)`、删除未用变量、从 artifact 15802950401 回填；第二轮 47251611386 changes/api/quality/contract/web/android/ci-ok 全绿。**遗留**：供货商后台 UI 未做（接口已就绪）；资质文件预览、真实采购付款与发票联调待后续 |
| T4.1 | 内容模型与发布流 | 已验证 | [#52](https://github.com/yueyoue/tizhi-platform/pull/52) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/47253321949) | 2026-12-04 | 需求 §4.4「撰写→合规预检→人工复核→发布→留痕」。**模型**：`contents`（栏目/标题/摘要/正文/作者/审核人/版本/状态/驳回原因）+ `content_versions`（`@@unique([contentId, version])`，撰写/提交/发布各留一版，含作者与审核人）+ `content_product_links`，迁移 `20261204120000_content_recommend`。**流程**：draft → 提交复核（版本号+1）→ 复核人 approve 只登记 reviewer/reviewedAt（作者不可复核自己的内容）→ publish（版本号+1、publishedAt、留痕）；**硬验收**：草稿或未复核内容 publish 一律 409。标题/摘要/正文各自走 T2.8 `content` 场景预检，命中即拒并写 `compliance_hit_logs`（e2e 锁定 C3「祛湿」）。**接口**：`POST /v1/admin/contents`、`POST /:id/submit`、`POST /:id/review`（content:review）、`POST /:id/publish`、`GET /v1/admin/contents`、`GET /:id/versions`，均写审计。**e2e** `content.e2e-spec.ts` 7 组覆盖 401/越权、预检命中、未复核禁发与分权、版本 3 版、前台可见性、模式 3 挂商品、埋点与全关。契约已重生成入库。**CI**：首轮 47252355629 / 次轮 47252693911 api 红（SKU 用 `enabled` 而实际字段是 `status=enabled`、兜底查询漏 `include skus`），第三轮 47252926951 api 红（复核与撰写版本号重复触发唯一键）→ 改为撰写/提交/发布三次留痕、复核只登记审核人，第三轮 artifact 15801982007 回填契约；第四轮 47253321949 changes/api/quality/contract/web/android/ci-ok 全绿 |
| T4.2 | 内容前台 | 已验证 | [#52](https://github.com/yueyoue/tizhi-platform/pull/52) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/47253321949) | 2026-12-04 | `GET /v1/content-categories` 返回四个栏目（体质科普/食材百科/四季养生/作息运动）；`GET /v1/contents` 公开只读，仅 `published`、按栏目筛选、limit/offset 分页、按发布时间倒序；`GET /v1/contents/:id` 仅已发布可读，草稿/复核中/驳回一律 404，出参**不含商品挂载字段**（验收「无商品挂载」）。e2e 锁定分页/栏目筛选与草稿详情 404。与 T4.1 同 PR #52，CI run 47253321949 全绿。**遗留**：安卓端内容频道 UI 未接（后端接口已就绪） |
| T4.3 | 推荐位与埋点 | 已验证 | [#52](https://github.com/yueyoue/tizhi-platform/pull/52) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/47253321949) | 2026-12-04 | `POST /v1/events` 记录 view/click/order + targetType/targetId/clientType（登录态、无健康数据）；`GET /v1/recommendations?scene=home|report|content` 统一出 `ingredientListEntry` + `items`。话术固定「猜你喜欢」，推荐依据仅浏览/下单行为（近 12 条去重）与客观栏目，不使用体质标签做功效关联；无行为时回退在售商品。模式 3 仅 `ingredient` 栏目已发布内容可挂商品，卡片只给商品名/规格/最低启用 SKU 价（无功效话术），体质类内容请求返回空；报告场景永不植入商品链接，只可能给食材清单文字入口。e2e 锁定挂商品权限、卡片字段、浏览后优先推荐与关闭后为空。与 T4.1 同 PR #52，CI run 47253321949 全绿 |
| T4.4 | 四模式开关 | 已验证 | [#52](https://github.com/yueyoue/tizhi-platform/pull/52) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/47253321949) | 2026-12-04 | `feature_switches` 表四个独立键：`mode1_report_ingredient_entry`（默认关）、`mode2_report_inline_links`（默认关）、`mode3_content_goods`（默认开）、`mode4_home_guess_you_like`（默认开）；启动期无需迁移种子，推荐/后台读取时 `upsert` 默认值。`GET /v1/admin/feature-switches`（content:read）、`PUT /v1/admin/feature-switches/:key`（content:config，仅系统管理员；未知 key 400、切换写审计）。**硬验收**：四个开关全关后，report 场景 `items=[]` 且 `ingredientListEntry=false`，home/content 场景 `items=[]`，评测链路无任何商品入口（商城入口本身保留）。e2e 已逐项断言。与 T4.1 同 PR #52，CI run 47253321949 全绿 |
| T5.1 | 六入口校验接入 | 已验证 | [#53](https://github.com/yueyoue/tizhi-platform/pull/53) [#54](https://github.com/yueyoue/tizhi-platform/pull/54) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48197035953) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48197231395) | 2026-12-09 | 设计稿 `docs/T5.1-six-entry-compliance-design.md`。六入口统一调用 T2.8 的 `ComplianceService.check()`（进程内同一判定与留痕，不再各写词表）：商品四位置（T3.1/T3.2 既有）+ 推荐语（`product_selling_point`，商品卖点为推荐文案来源）+ 内容（T4.1 既有）+ 评价（T3.10 既有）+ AI + 客服。**A 轮（#53，squash `bbe020a`）**：AI 网关在 V1–V9 通过后逐字段跑 `ai_output` 合规校验，命中即整包回落预置文案、不写缓存/报告，AI 留痕 `rejected`/`banned_word` 且 `validationErrors.source=compliance`；Mock 新增 `AI_MOCK_MODE=compliance`（V1–V9 能过但 C3「祛湿」命中）；拆 `ComplianceCoreModule` 供 AiModule 复用，避免 `AiModule→ComplianceModule→AdminModule→AiModule` 循环依赖（首轮因直接 export 服务 token 触发 `UnknownExportException`，改为重导出内核模块后绿）。**B 轮（#54，squash `7776e67`）**：新增 `POST /v1/compliance/cs-reply`，客服话术发送前服务端固定 `cs_reply` 场景预检（请求体 strict，不接受调用方传 scene），命中 400 + append-only 命中日志 + 审计 `compliance.cs_reply.check`（denied/success）；权限按 §6.2 复用 `order:write`，不扩 compliance 权限；契约 openapi/TS/Kotlin 重生成入库（FILES 剔新 test 桩行）。e2e `compliance-entries.e2e-spec.ts` 覆盖商品标题/卖点/详情/规格标签、推荐语、内容、评价回复、客服各一例命中 400 与按场景留痕（合法客服文案 200、越权 403），`ai-gateway.e2e-spec.ts` 覆盖 AI 入口；命中日志清理按 textDigest/subjectId 精确删除避免影响并行用例。CI 首轮 #53 api/contract 红（Nest 重导出）、#54 contract 红（产物未入库）→ 修复后 48197035953 / 48197231395 全绿。**遗留**：客服「发送」业务模块尚未建设，建成后复用本预检接口；复审工单流转不在本期；真机截图仍属 T3.11 遗留。 |
| T5.2 | AI 标识注入 | 已验证 | [#56](https://github.com/yueyoue/tizhi-platform/pull/56) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48212699693) | 2026-12-09 | 设计稿 `docs/T5.2-ai-identity-design.md`（需求 §8.2 / A2）。AI 标识常量 `AI_IDENTITY_TEXT`/`AI_DISCLOSURE_TEXT` 由公共 `renderAiIdentityMarkup()` 同时产出页头徽标与页脚说明，报告页 `renderReport` 与新增分享卡 `renderShareCard` 共用，杜绝漂移。**三处载体**：报告页（`format=html`）、导出长图（复用同一份 HTML，e2e 断言逐字相等）、分享卡（`format=card`，`ReportService.shareCardOf()` 从快照结论+版本实时渲染、只读不重算）。`assertReportInvariants()` 新增 `assertAiIdentity()`：徽标/说明缺一即抛错。**无关闭入口**：format 只识别 html/card、未知值回 JSON、hide 参数无效、能力开关与 strict 模板 schema 均无标识字段。e2e `report.e2e-spec.ts` 逐处断言三处标识与无关闭入口；纯函数单测 `report-renderer.spec.ts` 覆盖恒在/关不掉/缺标识抛错/确定性。CI 首轮 api 单测断言全量替换写错、contract 因 openapi-generator 下载限流 429；修断言并回填契约产物后 48212699693 全绿。**遗留**：长图/分享卡导出为图片由客户端对 HTML 截图完成（本任务保证源 HTML 恒带标识）；T5.3–T5.8 未开始。 |
| T5.3 | 关于页与资质公示 | 已验证 | [#57](https://github.com/yueyoue/tizhi-platform/pull/57) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48216255090) | 2026-12-09 | 设计稿 `docs/T5.3-qualifications-about-design.md`（需求 §4.3.3 / §8 / A12 / 验收标准第 4 条）。新增公开只读接口 `GET /v1/site/qualifications` 作**单一数据源**：固定四项证照（营业执照/食品经营许可/ICP/APP 备案）+ 第五项模型登记（模型名称/备案号/登记信息）+ GB/T 46939—2025 标准依据 + 演示占位声明；不挂鉴权守卫，未登录可访问。证照号均为 `示例-…`、图片 `mock://…` 并带免责声明，避免演示数据被当成真实资质，真实证照到位只改服务端常量。**安卓端**：`core/network` 新增 `QualificationsApi`/`QualificationsJson`（复用 HttpJson，无新依赖）；`AboutScreen` 关于页展示五类 + mock 图占位框 + 标准依据 + 声明，「我的」页加入口；商品详情页底部新增资质公示入口（§4.3.3）跳转关于页。e2e `qualifications.e2e-spec.ts` 断言未登录 200、五类齐全、mock 图与演示声明、标准依据；安卓单测 `QualificationsJsonTest.kt` 覆盖解析与路径版本化。CI 首轮 android 因 `const val path` 命名触发 ktlint `property-naming`、contract 因新增 DTO 漂移；改 `PATH` 并回填契约产物后 48216255090 全绿（changes/android/web/contract/api/quality/ci-ok 全 success）。**遗留**：真实证照/备案信息需运营提供后替换服务端常量与 mock 图；商品详情底部为公示入口、完整证照图集中在关于页。T5.4–T5.8 未开始。 |
| T5.4 | 隐私与 SDK 清单 | 已验证 | [#58](https://github.com/yueyoue/tizhi-platform/pull/58) [#59](https://github.com/yueyoue/tizhi-platform/pull/59) [#60](https://github.com/yueyoue/tizhi-platform/pull/60) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48701111928) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48703557583) [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48707403997) | 2026-12-11 | 设计稿 `docs/T5.4-privacy-policy-design.md`（需求 §4.7-3 / §9 / A9）。**第一步已交付**：新增公开只读接口 `GET /v1/site/privacy-policy`，`PrivacyPolicyService` 作单一数据源，版本 `1.0.0` / 生效 `2026-11-29` 与 T1.3 `privacy_policy` 协议版本对齐（只增不改、升版需新增 `agreement_version`）；返回正文六节（收集与使用、采集边界、健康数据单独同意、存储与安全、SDK 清单、政策更新）、五类收集项（字段/目的/必要性/保存期限逐项列明）、SDK 总体声明+四项清单（随包网络栈/Jetpack/Kotlin 库，统计/广告/推送/生物识别 SDK 明确「未接入」）、六项用户权利、联系方式与演示声明；明确不采集身份证号、人脸、舌象照片、精确位置、通讯录及主诉/病程/用药史/检查数值（§4.1.3 / A15 / A16）。**安卓端**：`core/network` 新增 `PrivacyPolicyApi`/`PrivacyPolicyJson`；`PrivacyPolicyScreen` 滚动展示全部章节；「我的」页与关于页加隐私政策入口，`MainActivity` 装配 `privacy-policy` 路由；不改文案、不自行拼接 SDK 清单。e2e `privacy-policy.e2e-spec.ts` 5 组（未登录 200/版本对齐、采集边界与单独同意、五类收集项字段齐全、SDK 清单含「未接入」、用户权利与演示声明）+ 安卓 `PrivacyPolicyJsonTest.kt` 2 组全绿。**契约**：新增 5 个 Swagger DTO，openapi/TS/Kotlin 重生成入库；注意仓库口径是 Kotlin 生成测试文件要保留、`.openapi-generator/FILES` 仍不记录 `src/test` 行（首轮误删测试桩致 contract diff 红，补回后绿）。CI 首轮仅 contract 漂移（产物未入库）→ artifact 回填；第二轮 FILES 误删 → 保留生成测试文件；第三轮 48701111928 changes/api/quality/contract/web/android/ci-ok 全绿。合并后 main 全量 CI 48701445339 全绿。**第二步：首启同意拦截（#59，squash `deacd84`）**：`core/common` 新增 `PrivacyPolicyVersion.CURRENT=1.0.0` 与纯函数 `PrivacyConsentGate.requiresConsent()`（未同意/旧版本重新弹窗）；`PrivacyConsentStore` 只存本地已同意版本；`MainActivity` 顶层门闩未同意时**不渲染 `DemoRoot`**，演示登录（首个网络请求）、设备号生成、同意留痕均不发生（A9）。弹窗 `PrivacyConsentGateScreen` 复用 `PrivacyPolicyBody` 展示随包快照 `LocalPrivacyPolicy.policy()`（同 1.0.0 版本镜像，含完整 SDK 清单），同意前零网络请求；「不同意并退出」关闭 Activity；「同意并继续」写本地版本并进入应用。`ConsentApi`/`HttpConsentApi` 登录成功后提交 `POST /v1/consents/grant`（仅 `privacy_policy` 一项，健康数据不打包），已有令牌的升级用户也会补提交；后端 409 旧版本时展示失败可重试。**测试**：`PrivacyConsentGateTest.kt`（首次/空值/旧版本/当前版本）、`ConsentBodyTest.kt`（只含 privacy_policy + 固定路径）全绿。CI 首轮 android 因 `"$SDK_STATEMENT完整…"` 字符串模板把中文当变量名编译失败，改 `"${SDK_STATEMENT}完整…"`；次轮 48703557583 changes/api/quality/contract/web/android/ci-ok 全绿。合并后 main 全量 CI 48703830085 全绿。**第三步：开屏一键关闭（#60，squash `2b39b53`）**：合规依据 §4.7-1 /《互联网弹窗信息推送服务管理规定》第五、八条（法条 A-12）。一期未接入第三方广告 SDK，新增本地品牌开屏位 `SplashAdScreen`（零网络/零素材/零传感器/不采集），排在同意门闩之后、`DemoRoot` 之前（不同意不展示开屏，同意前依旧零请求）。左上角常驻显著「广告」胶囊标识、右上角常驻 48dp「关闭 Ns」按钮（第一帧即可点、立即关闭，不等待倒计时）、`AUTO_CLOSE_SECONDS=3` 仅兜底；主体不设 `clickable`、不注册 `SensorManager`/加速度计、不 `startActivity`/导航，杜绝误触跳转（A11）。`core/common` 新增 `SplashAdPolicy` 把三条硬线做成常量 + `isCompliant()` 纯函数，开屏组合时 `check(isCompliant(...))` 固化契约，改坏即失败；`SplashAdPolicyTest.kt` 覆盖标识/关闭文案非空、摇一摇与点击跳转硬关闭，以及缺标识/藏关闭/开摇一摇/开跳转四种违规判不合规。CI 两轮（代码 48707160549、文档 48707403997）全绿，合并后 main 全量 CI 48707644260 全绿。**遗留**：A9 抓包与 A11 录屏的真机比对待用户侧执行（代码层已分别保证同意前无请求、开屏可一键关闭且无误触跳转）；正式发布前由法务/运营替换运营主体、联系方式与留存期限并升版；T5.7–T5.8 未开始。 |
| T5.5 | 数据报表 | 已验证 | [#61](https://github.com/yueyoue/tizhi-platform/pull/61) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48711606149) | 2026-12-11 | 设计稿 `docs/T5.5-metrics-design.md`（需求 §5.1 / §6.1 匿名归因，依赖 T3.4 订单 / T2.4 评测）。新增 `metrics` 模块：`GET /v1/admin/metrics/overview`（`system:read` 权限，按 §6.2 仅 system_admin 可见，成功与越权均写审计），可选闭区间 `from`/`to`（ISO 日期或日期时间，非法/from>to 返 400）。**口径抽成纯函数 `computeMetrics`（三端同一口径）**：GMV=已成交状态（paid/shipped/completed/refunding/refunded）订单 `total−refunded` 之和，pending/cancelled 不计、单笔退款超额按 0 兜底；订单总数/支付订单数（`paidAt!=null`）/状态分布；评测完成率=submitted/(in_progress+submitted)；报告完成率=submitted 会话中有报告的会话数/submitted（按会话去重，多模板版本不重复）；转化漏斗 view→order→paid（下单取 `max(埋点事件, 订单事实)` 防漏报、支付取支付订单数，后两步转化率相对首步）；比率 4 位小数、分母 0 记 0。service 只用 Prisma 取事实（`ReportSnapshot` 无会话关联，先取窗口内 submitted id 再回填报告去重）。**测试**：`metrics-core.spec.ts` 6 组（状态过滤/退款扣减、订单与支付数分离、完成率精度、漏斗转化率、空样本、退款超额）；`metrics.e2e-spec.ts` 用 **2026-01 专属时间窗 + 受控样本**（5 笔订单覆盖各状态、3 会话含 2 submitted、1 会话双模板报告、10 view+3 order 事件）断言 GMV=11600 分/完成率 0.6667/报告完成率 0.5/漏斗 10→5→3，另测 401、platform_ops 与普通用户 403、窗口外全 0、非法参数 400、成功审计（时间窗隔离避免并行 e2e 串扰）。**前端**：`api/metrics.ts` + `pages/MetricsPage.tsx`（GMV 元/订单数/评测完成率/报告完成率四指标卡 + 漏斗 + 状态分布 + 日期筛选，默认近 30 天），`App.tsx` 注册 `/metrics`、`MainLayout` 加菜单；金额分转元、比率转百分比只在前端格式化。**契约**：新增 2 个 Swagger DTO，openapi/TS/Kotlin 重生成入库，Kotlin 生成测试文件保留、`.openapi-generator/FILES` 剔除 `src/test` 行。CI 三轮：首轮 48710925446 api/contract 因两处 TS 类型错误（dto 未 re-export 类型、Prisma count distinct 类型）红，改从 metrics-core 导类型 + findMany distinct 取 length；次轮 48711190357 仅 contract 漂移（新增 DTO 产物未入库）→ artifact 回填；三轮 48711606149 changes/quality/web/contract/api/android/ci-ok 全绿。合并后 main 全量 CI 48711899470 全绿。**遗留**：内容阅读/商品维度报表依赖运营数据积累后续扩展；"与数据一致"以 e2e 受控样本校验，真实运营数据待积累后人工核对。 |
| T5.6 | 可观测 | 已验证 | [#62](https://github.com/yueyoue/tizhi-platform/pull/62) | [ci](https://github.com/yueyoue/tizhi-platform/actions/runs/48714725275) | 2026-12-11 | 设计稿 `docs/T5.6-observability-design.md`（依赖 T0.2 pino 结构化日志，验收「人为抛错可在上报端查到」）。**一期不接第三方 Sentry/APM**，做自包含上报端：全局 `HttpExceptionFilter` 将 5xx 写入 `ErrorReporter`（进程内环形缓冲 200 条）+ `JsonLogger.event('observability.error')` 结构化日志；4xx 只计请求指标不污染上报端；未知异常内部 message（可能含密钥/SQL）绝不进入响应与上报端，对外固定「服务器内部错误」。新增可观测中间件透传/生成 `x-request-id`（1–64 位安全字符，非法换 UUID）并回写响应头，响应 `finish` 时记方法/去 query 路径/状态/耗时/端类型。**关键指标** `RuntimeMetrics`（环形 2000 条）+ 纯函数 `summarizeRequests()`：请求量、2xx/3xx/4xx/5xx 分布、错误率、平均/P95 延迟、热门路径；与 T5.5 业务报表口径分离。接口 `GET /v1/admin/observability/errors`（可按 requestId/code 过滤、limit 1–200）与 `/metrics`，`system:read` 权限（§6.2 仅管理员）+ 成功审计；非生产 `GET /v1/system/fault` 人为抛错（`ApiExcludeEndpoint` 不进 OpenAPI、生产 404）。**前端** `api/observability.ts` + `ObservabilityPage.tsx`（指标卡 + 错误表 + requestId 过滤 + 30s 自动刷新），接入菜单与 `/observability`。**测试**：单测覆盖口径/上报端/指标/过滤器上报/中间件/DTO；e2e 用唯一 requestId 触发 fault → 500 + 响应头回写 → 管理员按 id 在上报端查到（断言字段与安全 message，不含异常原文），覆盖 4xx 不上报、指标快照、401/403/400。**踩坑**：① `ObservabilityModule` 需自带 `PrismaService`（`AdminModule` 导出的 `RbacGuard` 依赖它但未导出 provider）；② `consent.e2e-spec.ts` 自建探针模块也注册 `HttpExceptionFilter` 却不提供新依赖 → 过滤器构造参数加 `@Optional()`；③ P50 断言写错（10 样本 ceil(5)-1 → 50 非 60）；④ 中间件单测 req 需显式 `ObservabilityRequest` 类型。**契约**：新增 5 个 Swagger DTO，openapi/TS/Kotlin 重生成入库，Kotlin 生成测试文件保留、FILES 剔 `src/test` 行；fault 端点确认未入契约。CI 四轮：首轮 48712848565 DI 缺失 + 单测断言/类型错；次轮 48713892185 探针模块 DI 红；三轮 48714322809 api/web/quality 绿、仅 contract 漂移→artifact 回填；四轮 48714725275 全绿。合并后 main 全量 CI 48714994287 全绿。**遗留**：进程内缓冲重启即清、跨实例聚合待接外部采集端（stdout 已结构化可直接对接）；指标异常预警一期不做（§4.1.1 不做健康风险评估）；T5.7–T5.8 未开始。 |
| T5.7 | 出包流程 | 未开始 | — | — | — | — |
| T5.8 | 上线自查自动化 | 未开始 | — | — | — | — |

---

## 7 里程碑

| 里程碑 | 范围 | 可演示什么 | 估算 |
| --- | --- | --- | --- |
| **M0 骨架** | P0 | 三端能编译，CI 三作业绿，APK 可下载 | 1 周 |
| **M1 评测闭环** | P1 + P2 | 登录 → 27 题分屏 → 结果页（H5） → 报告 → 建议页 | 2–3 周 |
| **M2 商城闭环** | P3 | 浏览 → 下单 → Mock 支付 → 发货 → 售后 | 2–3 周 |
| **M3 内容与合规** | P4 + P5 | 内容发布、四模式开关、六入口校验、出包 | 1–2 周 |

**MVP-0 建议（最值得先做的一版）**：T0.1–T0.8 + T1.1/T1.2 + T2.1–T2.6 + T2.9/T2.10，约 2 周。这一版不含商城，能完整演示"答题 → 3D 结果 → 报告"，正好用来验证你最初的核心假设。商城等验证完再投入，能省掉 60% 前期工作量。

---

## 8 约束与风险（开工前请先认下）

| # | 风险 | 影响 | 应对 |
| --- | --- | --- | --- |
| 1 | CI 无法验证真实 UI | 页面可能"编得过但不好用" | 每 UI 任务 PR 附真机截图/录屏；你本地装 APK 验收 |
| 2 | 3D 素材缺失 | 结果页做不出最终观感 | 先用人体轮廓占位 + 锚点坐标；素材到位只换图 |
| 3 | 外部凭证缺失 | 支付/短信/发票/大模型无法真跑 | Provider 抽象 + Mock；凭证到位后只换实现 |
| 4 | 27 题标准文本未取得 | T2.1 阻塞 | 先用样例题库跑通引擎；文本到位后仅替换配置，不改代码 |
| 5 | Actions 配额 | 月中触顶后 CI 停摆 | 安卓只在 PR + main 跑；日常靠 lint/unit；必要时把仓库转公开（免费无限，但你得接受代码公开） |
| 6 | AI 单次改动过大 | review 不动、错误难定位 | PR ≤400 行；超了先拆任务 |
| 7 | 盲写循环慢 | 每轮 5–10 分钟 | 每任务先绿再下一个；不要并行堆未编译通过的任务 |
| 8 | 合规靠代码拦不全 | 词库不全导致漏放 | 词库初版由人工补全，每季度复核；`/check` 全站强制调用 |
| 9 | 小程序后期接入 | 域名未备案、账号未打通、渲染方式选错导致返工 | 见 §2.5 五项预留；API 域名与开放平台主体现在就规划 |

---

## 9 与需求文档的对应关系

| 任务组 | 需求文档章节 |
| --- | --- |
| P0 | 第十章 技术架构 |
| P1 | 第九章 个人信息保护、第六章 权限矩阵、4.7 客户端禁止事项 |
| P2 | 第四章 4.1（13 小节）、附录 D |
| P3 | 第四章 4.3、第五章 5.1/5.2、第七章 资金结算 |
| P4 | 第四章 4.4、4.5 |
| P5 | 第三章合规基线、第八章 AI 合规、第十二章 资质、第十四章验收 A1–A20 |

每个任务必须能指回上表某一行——指不回去的，说明需求没写清，先补需求再开发。

---

## 10 开工前请你确认的三件事

1. **仓库**：新建私有仓 `platform`，把需求文档 V2.1 放进 `docs/`，并给 `main` 开保护规则。
2. **技术栈**：确认走自研（TS + Kotlin）。若要改走 ShopXO（PHP），告诉我，我把 T0.2/T0.3/T3.1–T3.5 换成二次开发任务。
3. **样例素材**：给我一版"3D 小人占位图 + 5 个标签位置"的示意（哪怕手画），T2.10 才能一次做对。
4. **域名与开放平台**：确定 API 域名（HTTPS + 备案）与微信开放平台主体绑定关系，这是小程序接入的前置，也是 §2.5 第 5 项的前提。

---

**文档结束**

> 本文件是开发执行主文档，每次合并后更新第 6 章进度表。需求变更以 V2.1 为准，本文件只记录"怎么做、做到哪"。
> V1.1 相对 V1.0 的增量仅限 §2.5 与四处任务修订，其余结论不变。
