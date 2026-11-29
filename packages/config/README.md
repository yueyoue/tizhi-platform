# @tizhi/config

全仓共享工具配置：

- `eslint.config.mjs` — ESLint 扁平配置（TypeScript 规则）
- `tsconfig/base.json` — TypeScript 基础编译配置

各包通过相对路径引用（`extends` / `import`），保证 pnpm 严格依赖下解析稳定。
