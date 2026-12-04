import { z } from 'zod';

/**
 * 环境变量 schema —— 启动即校验，缺项/非法值立即失败（fail fast）。
 * 仓库只提交 .env.example，真实值经部署环境注入。
 */
const baseEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL 必填'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  // access token 签名密钥；生产环境必须显式配置（下方 refine 拦截默认值）
  AUTH_TOKEN_SECRET: z
    .string()
    .min(16, 'AUTH_TOKEN_SECRET 至少 16 位')
    .default('dev-only-secret-change-me!'),
  // AI 网关（T2.7，需求 §8.2）：默认 mock（CI 与无凭证环境）；生产禁止 mock（见下方 refine）
  LLM_PROVIDER: z.enum(['mock', 'openai-compatible']).default('mock'),
  /** 3 秒硬上限（§8.2）；测试可调小以缩短等待 */
  LLM_TIMEOUT_MS: z.coerce.number().int().min(100).max(30_000).default(3000),
  LLM_MODEL: z.string().min(1).default('mock-tizhi-v1'),
  LLM_MODEL_VERSION: z.string().min(1).default('mock-2026.11'),
  /** openai-compatible 端点；key 只经部署环境注入，不进仓库 */
  LLM_BASE_URL: z.string().url().optional(),
  LLM_API_KEY: z.string().min(1).optional(),
  /** 仅 Mock：故障注入模式（e2e 用），生产无效 */
  AI_MOCK_MODE: z
    .enum([
      'ok',
      'timeout',
      'malformed',
      'unsafe',
      'dosage',
      'link',
      'unknown_entry',
      'new_conclusion',
    ])
    .default('ok'),
  // 对象存储（T3.1 图片上传，需求 §3.3）：私有桶 + 签名 URL；密钥只经部署环境注入
  S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
  S3_BUCKET: z.string().min(1).default('tizhi-media'),
  S3_ACCESS_KEY: z.string().min(1).default('minioadmin'),
  S3_SECRET_KEY: z.string().min(1).default('minioadmin'),
  // 支付（T3.5）：默认 mock（CI 与无商户号环境）；真实联调切 wechat 并注入商户号密钥（S8）
  PAYMENT_PROVIDER: z.enum(['mock', 'wechat']).default('mock'),
  WECHAT_APPID: z.string().min(1).optional(),
  WECHAT_MCHID: z.string().min(1).optional(),
  WECHAT_API_V3_KEY: z.string().min(1).optional(),
  WECHAT_CERT_PEM: z.string().min(1).optional(),
  /** 微信回调时间戳容忍窗口（秒），防重放；默认 5 分钟 */
  WECHAT_CALLBACK_TOLERANCE_SECONDS: z.coerce.number().int().min(30).max(3600).default(300),
  // 电子发票（T3.9）：默认 mock（CI 与无发票服务商凭证环境）；真实联调切 external 并注入密钥（S8）
  INVOICE_PROVIDER: z.enum(['mock', 'external']).default('mock'),
  INVOICE_API_KEY: z.string().min(1).optional(),
  /** 演示登录开关（仅演示/开发环境）：`POST /v1/auth/demo-login` 免短信换 token，生产禁止开启 */
  DEMO_LOGIN_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export const envSchema = baseEnvSchema.superRefine((env, ctx) => {
  if (env.NODE_ENV === 'production' && env.DEMO_LOGIN_ENABLED) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['DEMO_LOGIN_ENABLED'],
      message: '生产环境禁止开启演示登录（请设置 DEMO_LOGIN_ENABLED=false）',
    });
  }
  if (env.NODE_ENV === 'production' && env.LLM_PROVIDER === 'mock') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['LLM_PROVIDER'],
      message:
        '生产环境禁止使用 mock 模型提供方（LLM_PROVIDER=openai-compatible 并配置 LLM_BASE_URL/LLM_API_KEY）',
    });
  }
  if (env.NODE_ENV === 'production' && env.PAYMENT_PROVIDER === 'mock') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['PAYMENT_PROVIDER'],
      message:
        '生产环境禁止使用 mock 支付通道（PAYMENT_PROVIDER=wechat 并配置 WECHAT_APPID/WECHAT_MCHID/WECHAT_API_V3_KEY）',
    });
  }
  if (
    env.PAYMENT_PROVIDER === 'wechat' &&
    (!env.WECHAT_APPID || !env.WECHAT_MCHID || !env.WECHAT_API_V3_KEY)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['WECHAT_MCHID'],
      message:
        '选择 wechat 支付需配置 WECHAT_APPID / WECHAT_MCHID / WECHAT_API_V3_KEY（WECHAT_CERT_PEM 联调时补）',
    });
  }
  if (env.NODE_ENV === 'production' && env.INVOICE_PROVIDER === 'mock') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['INVOICE_PROVIDER'],
      message: '生产环境禁止使用 mock 发票通道（INVOICE_PROVIDER=external 并配置 INVOICE_API_KEY）',
    });
  }
  if (env.INVOICE_PROVIDER === 'external' && !env.INVOICE_API_KEY) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['INVOICE_API_KEY'],
      message: '选择 external 发票通道需配置 INVOICE_API_KEY（密钥只经部署环境注入）',
    });
  }
  if (
    env.NODE_ENV === 'production' &&
    (env.S3_ACCESS_KEY === 'minioadmin' || env.S3_SECRET_KEY === 'minioadmin')
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['S3_ACCESS_KEY'],
      message: '生产环境禁止使用默认对象存储密钥（S3_ACCESS_KEY/S3_SECRET_KEY 必须显式配置）',
    });
  }
});

export type Env = z.infer<typeof baseEnvSchema>;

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
  return baseEnvSchema.shape.AUTH_TOKEN_SECRET.parse(source.AUTH_TOKEN_SECRET);
}
