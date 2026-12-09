import { CONSTITUTION_LABELS, type AgeBand, type ConstitutionDimension } from '@tizhi/shared';

/** 模型调用上下文：只给「已确定的结论要素」，不给作答明细（§4.1.7） */
export interface LlmCompleteRequest {
  system: string;
  user: string;
  timeoutMs: number;
  context: {
    dimensions: readonly string[];
    entryCodes: readonly string[];
    ageBand: AgeBand;
  };
}

export interface LlmCompleteResult {
  text: string;
  provider: string;
  model: string;
  modelVersion: string;
  latencyMs: number;
}

export interface LlmProvider {
  readonly name: string;
  readonly model: string;
  readonly modelVersion: string;
  complete(request: LlmCompleteRequest): Promise<LlmCompleteResult>;
}

/** 故障注入模式（仅 Mock）：e2e 用它逐条验证校验矩阵与降级 */
export const AI_MOCK_MODES = [
  'ok',
  'timeout',
  'malformed',
  'unsafe',
  'dosage',
  'link',
  'unknown_entry',
  'new_conclusion',
  // T5.1：V1–V9 能过、但 C 词库会拦（C3 功效词），用于验证 AI 入口的合规校验
  'compliance',
] as const;
export type AiMockMode = (typeof AI_MOCK_MODES)[number];

/**
 * Mock 模型（默认实现，CI 与无凭证环境走这里）。
 *
 * 设计要点：
 * - 输出由**入口 context** 驱动（不写死），否则无法证明改写确实按 entryCode 映射；
 * - 故障注入每次调用时读 `AI_MOCK_MODE`，便于 e2e 在同一进程内切换模式；
 * - `timeout` 模式故意拖过 `timeoutMs`，由网关的竞速超时中断。
 */
export class MockLlmProvider implements LlmProvider {
  readonly name = 'mock';

  get model(): string {
    return process.env.LLM_MODEL ?? 'mock-tizhi-v1';
  }

  get modelVersion(): string {
    return process.env.LLM_MODEL_VERSION ?? 'mock-2026.11';
  }

  async complete(request: LlmCompleteRequest): Promise<LlmCompleteResult> {
    const started = Date.now();
    const mode = readMockMode();

    if (mode === 'timeout') {
      await new Promise((resolve) => setTimeout(resolve, request.timeoutMs + 200));
    }

    return {
      text: buildMockText(mode, request),
      provider: this.name,
      model: this.model,
      modelVersion: this.modelVersion,
      latencyMs: Date.now() - started,
    };
  }
}

function readMockMode(): AiMockMode {
  const raw = process.env.AI_MOCK_MODE;
  return (AI_MOCK_MODES as readonly string[]).includes(raw ?? '') ? (raw as AiMockMode) : 'ok';
}

function buildMockText(mode: AiMockMode, request: LlmCompleteRequest): string {
  const dimension = request.context.dimensions[0] as ConstitutionDimension | undefined;
  const label = dimension ? CONSTITUTION_LABELS[dimension] : null;

  const payload: {
    interpretation: string;
    suggestions: { entryCode: string; body: string }[];
  } = {
    interpretation: label
      ? `以${label}为主，日常注意作息规律与适度活动。`
      : '各项得分均未达到判定阈值，保持作息规律即可。',
    suggestions: request.context.entryCodes.map((entryCode) => ({
      entryCode,
      body: `可参考建议条目「${entryCode}」，按自身情况调整。`,
    })),
  };

  switch (mode) {
    case 'malformed':
      return '抱歉，我无法完成本次改写。';
    case 'unsafe':
      payload.interpretation = '坚持一段时间即可根治，不必在意。';
      break;
    case 'dosage':
      if (payload.suggestions[0]) {
        payload.suggestions[0].body = '每日 15g，煮水饮用。';
      }
      break;
    case 'link':
      payload.interpretation = '更多内容见 https://example.com 。';
      break;
    case 'unknown_entry':
      payload.suggestions = [{ entryCode: 'diet_not_exist_99', body: '无关建议。' }];
      break;
    case 'new_conclusion':
      payload.interpretation = '你可能还有肾虚，建议进一步检查。';
      break;
    case 'compliance':
      payload.interpretation = '以气虚质为主，日常注意祛湿与作息规律。';
      break;
    default:
      break;
  }

  return JSON.stringify(payload);
}

type FetchLike = (
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body: string;
    signal: AbortSignal;
  },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/**
 * OpenAI 兼容端点适配器（本期只留骨架：无凭证不联调）。
 * 用自定义 `FetchLike` 断言而不是引 DOM/undici 类型，避免 tsconfig lib 依赖。
 */
export class OpenAiCompatibleProvider implements LlmProvider {
  readonly name = 'openai-compatible';
  readonly model: string;
  readonly modelVersion: string;

  constructor(
    private readonly config: {
      baseUrl: string;
      apiKey: string;
      model: string;
      modelVersion: string;
    },
  ) {
    this.model = config.model;
    this.modelVersion = config.modelVersion;
  }

  async complete(request: LlmCompleteRequest): Promise<LlmCompleteResult> {
    const fetchImpl = (globalThis as unknown as { fetch?: FetchLike }).fetch;
    if (!fetchImpl) {
      throw new Error('当前运行时不支持 fetch，无法调用 openai-compatible 端点');
    }

    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), request.timeoutMs);
    try {
      const response = await fetchImpl(
        `${this.config.baseUrl.replace(/\/$/, '')}/chat/completions`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${this.config.apiKey}`,
          },
          body: JSON.stringify({
            model: this.config.model,
            temperature: 0.3,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: request.system },
              { role: 'user', content: request.user },
            ],
          }),
          signal: controller.signal,
        },
      );
      if (!response.ok) {
        throw new Error(`模型端点返回 ${response.status}`);
      }
      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = data.choices?.[0]?.message?.content ?? '';
      return {
        text,
        provider: this.name,
        model: this.model,
        modelVersion: this.modelVersion,
        latencyMs: Date.now() - started,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

/** 注入令牌：网关只依赖接口，测试可替换实现 */
export const LLM_PROVIDER = Symbol('LLM_PROVIDER');

export function createLlmProvider(): LlmProvider {
  const provider = process.env.LLM_PROVIDER ?? 'mock';
  if (provider === 'openai-compatible') {
    const baseUrl = process.env.LLM_BASE_URL;
    const apiKey = process.env.LLM_API_KEY;
    if (!baseUrl || !apiKey) {
      throw new Error('LLM_PROVIDER=openai-compatible 需要 LLM_BASE_URL 与 LLM_API_KEY');
    }
    return new OpenAiCompatibleProvider({
      baseUrl,
      apiKey,
      model: process.env.LLM_MODEL ?? 'gpt-4o-mini',
      modelVersion: process.env.LLM_MODEL_VERSION ?? 'unknown',
    });
  }
  return new MockLlmProvider();
}
