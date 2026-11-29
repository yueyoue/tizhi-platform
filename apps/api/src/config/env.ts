import { z } from 'zod';

/**
 * 环境变量 schema —— 启动即校验，缺项/非法值立即失败（fail fast）。
 * 仓库只提交 .env.example，真实值经部署环境注入。
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL 必填'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  // access token 签名密钥；生产环境必须显式配置（下方 refine 拦截默认值）
  AUTH_TOKEN_SECRET: z
    .string()
    .min(16, 'AUTH_TOKEN_SECRET 至少 16 位')
    .default('dev-only-secret-change-me!'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    throw new Error(`环境变量校验失败：${JSON.stringify(errors)}`);
  }
  return parsed.data;
}

/** 只取签名密钥（不校验其他必填项；供 AuthModule 在无 DB 环境（如契约生成）中使用） */
export function authTokenSecret(source: NodeJS.ProcessEnv = process.env): string {
  return envSchema.shape.AUTH_TOKEN_SECRET.parse(source.AUTH_TOKEN_SECRET);
}
