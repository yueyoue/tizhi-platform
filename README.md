# 中医体质养生平台

中医体质评测 → 养生建议 → 自营健康食品商城。安卓原生 APP + 管理后台。

## 文档

- [需求文档 V2.1](docs/requirements-v2.1.md) — 功能范围、合规约束、验收标准（含体质评测模块设计）
- [开发执行计划与进度](docs/DEV_PROGRESS.md) — 任务清单、CI 方案、SOP、进度表

## 技术栈（规划）

| 层 | 选型 |
| --- | --- |
| API | Node + TypeScript（NestJS）+ PostgreSQL + Prisma |
| 后台 | React + TypeScript + Vite + Ant Design |
| 安卓 | Kotlin + Jetpack Compose |

## 开发方式

逐项开发：每个任务一个小 PR → GitHub Actions 编译测试 → 更新 `docs/DEV_PROGRESS.md` 进度表。

## 合规基线

本项目为非医疗机构的养生保健服务，不提供诊疗、处方、检验解读。体质判定依据 GB/T 46939—2025。
内容与商品表述不得涉及疾病预防、治疗功能。
