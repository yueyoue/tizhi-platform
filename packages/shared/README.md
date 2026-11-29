# @tizhi/shared

全仓共享资产（**代码资产，变更必须走 PR**）：

- 常量与枚举（API 前缀、错误码、端类型等）
- 词库：禁用词、可用表述、标签枚举、食材白名单（《既是食品又是中药材的物质目录》）

脚本：`pnpm --filter @tizhi/shared build | lint | test`
