import { Inject, Injectable } from '@nestjs/common';
import {
  fallbackInterpretation,
  primaryRejectReason,
  validateAiOutput,
  type AiOutput,
  type AiRejectReason,
  type AgeBand,
  type ScoringResult,
} from '@tizhi/shared';
import type { Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';

import { ComplianceService, type ComplianceCheckView } from '../compliance/compliance.service';
import { AiService, type AiCachePayload } from './ai.service';
import {
  LLM_PROVIDER,
  type LlmCompleteRequest,
  type LlmCompleteResult,
  type LlmProvider,
} from './llm-provider';

/** 可被改写的建议条目（entryCode 是白名单依据，正文是改写对象） */
export interface AiRewriteAdviceEntry {
  entryCode: string;
  body: string;
}

export interface AiRewriteInput {
  userId: string;
  assessmentSessionId: string;
  conclusion: ScoringResult;
  advice: readonly AiRewriteAdviceEntry[];
  adviceVersion: string;
  templateVersion: string;
  /** 档案表接入前为 unknown（见 §4.2：只取年龄段，不采集生日） */
  ageBand?: AgeBand;
}

/** 回落原因：`no_prompt` 表示还没有已发布提示词（首次部署的常态） */
export type AiFallbackReason = AiRejectReason | 'timeout' | 'upstream_error' | 'no_prompt';

export interface AiRewriteResult {
  source: 'ai' | 'fallback';
  interpretation: string;
  adviceBodies: Record<string, string>;
  modelVersion: string;
  promptVersion: string;
  cacheHit: boolean;
  status: 'success' | 'rejected' | 'timeout' | 'error';
  reason: AiFallbackReason | null;
}

class AiTimeoutError extends Error {
  constructor() {
    super('AI 调用超时');
    this.name = 'AiTimeoutError';
  }
}

/** 结论要素 → 送模型的维度列表（主体质在前，兼夹在后；平和质不参与兼夹由 T2.2 保证） */
export function dimensionsOf(conclusion: ScoringResult): string[] {
  return [
    ...(conclusion.primary ? [conclusion.primary.dimension] : []),
    ...conclusion.concurrent.map((item) => item.dimension),
  ];
}

/** 结论指纹：只取判定要素与分数，不含作答明细 —— 缓存与留痕都用它，避免存个人数据 */
export function conclusionDigest(conclusion: ScoringResult): string {
  const canonical = {
    primary: conclusion.primary
      ? {
          dimension: conclusion.primary.dimension,
          level: conclusion.primary.level,
          basic: conclusion.primary.basic ?? false,
          convertedScore: Number(conclusion.primary.convertedScore.toFixed(2)),
        }
      : null,
    concurrent: conclusion.concurrent.map((item) => ({
      dimension: item.dimension,
      level: item.level,
      convertedScore: Number(item.convertedScore.toFixed(2)),
    })),
    scores: conclusion.dimensions.map((item) => ({
      dimension: item.dimension,
      convertedScore: Number(item.convertedScore.toFixed(2)),
      answeredCount: item.answeredCount,
    })),
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

/**
 * AI 网关编排（T2.7，需求 §4.1.7 三道校验 + §8.2 缓存与降级，验收 A10）。
 *
 * 调用顺序：取提示词 → 查缓存 → 调模型（硬超时）→ V1–V9 契约校验 → 合规词库校验
 * （T5.1 `ai_output` 场景）→ 写缓存/回落。两层校验共用同一份词库但职责不同：前者防
 * 模型乱写结构，后者统一出规则 ID 与不可篡改的命中留痕；命中任一即整包回落预置文案。
 * 无论走哪条分支都会写一条留痕；任何失败都**不抛错**，只返回 fallback，
 * 保证「模型故障不影响报告生成」。
 */
@Injectable()
export class AiGatewayService {
  constructor(
    private readonly ai: AiService,
    private readonly compliance: ComplianceService,
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider,
  ) {}

  /** 后台健康度用：当前生效的 provider/模型标识（不回传 key） */
  providerInfo(): { provider: string; model: string; modelVersion: string } {
    return {
      provider: this.provider.name,
      model: this.provider.model,
      modelVersion: this.provider.modelVersion,
    };
  }

  async rewrite(input: AiRewriteInput): Promise<AiRewriteResult> {
    const prompt = await this.ai.currentPrompt();
    const dimensions = dimensionsOf(input.conclusion);
    const ageBand = input.ageBand ?? 'unknown';
    const fallbackText = fallbackInterpretation(dimensions);

    const fallback = (
      status: AiRewriteResult['status'],
      reason: AiFallbackReason,
      promptVersion: string,
    ): AiRewriteResult => ({
      source: 'fallback',
      interpretation: fallbackText,
      adviceBodies: {},
      modelVersion: this.provider.modelVersion,
      promptVersion,
      cacheHit: false,
      status,
      reason,
    });

    if (!prompt) {
      // 首次部署尚未发布提示词：属于常态，不算异常
      await this.ai.recordInvocation({
        userId: input.userId,
        assessmentSessionId: input.assessmentSessionId,
        provider: this.provider.name,
        model: this.provider.model,
        modelVersion: this.provider.modelVersion,
        promptVersion: 'none',
        status: 'error',
        reasonCode: 'no_prompt',
        latencyMs: 0,
        inputDigest: '',
        requestSummary: this.requestSummary(input, dimensions, ageBand, 'none'),
      });
      return fallback('error', 'no_prompt', 'none');
    }

    const digest = conclusionDigest(input.conclusion);
    const cacheKey = createHash('sha256')
      .update(
        JSON.stringify({
          conclusionDigest: digest,
          adviceVersion: input.adviceVersion,
          templateVersion: input.templateVersion,
          promptVersion: prompt.version,
          ageBand,
        }),
      )
      .digest('hex');
    const requestSummary = this.requestSummary(input, dimensions, ageBand, prompt.version);

    const cached = await this.ai.getCache(cacheKey);
    if (cached) {
      await this.ai.recordInvocation({
        userId: input.userId,
        assessmentSessionId: input.assessmentSessionId,
        provider: this.provider.name,
        model: this.provider.model,
        modelVersion: this.provider.modelVersion,
        promptVersion: prompt.version,
        cacheHit: true,
        status: 'success',
        latencyMs: 0,
        inputDigest: digest,
        requestSummary,
      });
      return {
        source: 'ai',
        interpretation: cached.interpretation,
        adviceBodies: cached.adviceBodies,
        modelVersion: this.provider.modelVersion,
        promptVersion: prompt.version,
        cacheHit: true,
        status: 'success',
        reason: null,
      };
    }

    const request: LlmCompleteRequest = {
      system: prompt.systemPrompt,
      user: renderUserTemplate(prompt.userTemplate, {
        conclusion: this.conclusionSection(input.conclusion, dimensions, ageBand),
        advice: input.advice.map((entry) => `- ${entry.entryCode}: ${entry.body}`).join('\n'),
        ageBand,
      }),
      timeoutMs: llmTimeoutMs(),
      context: {
        dimensions,
        entryCodes: input.advice.map((entry) => entry.entryCode),
        ageBand,
      },
    };

    let completion: LlmCompleteResult;
    try {
      completion = await this.completeWithTimeout(request);
    } catch (error) {
      const timeout = error instanceof AiTimeoutError;
      await this.ai.recordInvocation({
        userId: input.userId,
        assessmentSessionId: input.assessmentSessionId,
        provider: this.provider.name,
        model: this.provider.model,
        modelVersion: this.provider.modelVersion,
        promptVersion: prompt.version,
        status: timeout ? 'timeout' : 'error',
        reasonCode: timeout ? 'timeout' : 'upstream_error',
        latencyMs: llmTimeoutMs(),
        inputDigest: digest,
        requestSummary,
      });
      return fallback(
        timeout ? 'timeout' : 'error',
        timeout ? 'timeout' : 'upstream_error',
        prompt.version,
      );
    }

    const validation = validateAiOutput(
      completion.text,
      input.advice.map((entry) => entry.entryCode),
      dimensions as never,
    );

    if (!validation.ok || !validation.output) {
      const reason = primaryRejectReason(validation.issues);
      await this.ai.recordInvocation({
        userId: input.userId,
        assessmentSessionId: input.assessmentSessionId,
        provider: completion.provider,
        model: completion.model,
        modelVersion: completion.modelVersion,
        promptVersion: prompt.version,
        status: 'rejected',
        reasonCode: reason,
        latencyMs: completion.latencyMs,
        inputDigest: digest,
        requestSummary,
        responseRaw: completion.text,
        validationErrors: validation.issues as unknown as Prisma.InputJsonValue,
      });
      return fallback('rejected', reason, prompt.version);
    }

    // T5.1：V1–V9 通过后仍要过统一合规引擎（如 C3「祛湿」不在 AI 疗效词表内）。
    // 命中即整包拒绝并写命中日志，不把违规文案写进缓存或报告。
    const blocked = await this.firstComplianceBlock(input, validation.output);
    if (blocked) {
      await this.ai.recordInvocation({
        userId: input.userId,
        assessmentSessionId: input.assessmentSessionId,
        provider: completion.provider,
        model: completion.model,
        modelVersion: completion.modelVersion,
        promptVersion: prompt.version,
        status: 'rejected',
        reasonCode: 'banned_word',
        latencyMs: completion.latencyMs,
        inputDigest: digest,
        requestSummary,
        responseRaw: completion.text,
        validationErrors: {
          source: 'compliance',
          ruleSetVersion: blocked.ruleSetVersion,
          hits: blocked.hits.map((hit) => ({ ruleId: hit.ruleId, term: hit.term })),
        } as unknown as Prisma.InputJsonValue,
      });
      return fallback('rejected', 'banned_word', prompt.version);
    }

    const payload: AiCachePayload = {
      interpretation: validation.output.interpretation,
      adviceBodies: Object.fromEntries(
        validation.output.suggestions.map((suggestion) => [suggestion.entryCode, suggestion.body]),
      ),
    };

    await this.ai.putCache({
      cacheKey,
      promptVersion: prompt.version,
      modelVersion: completion.modelVersion,
      payload,
    });
    await this.ai.recordInvocation({
      userId: input.userId,
      assessmentSessionId: input.assessmentSessionId,
      provider: completion.provider,
      model: completion.model,
      modelVersion: completion.modelVersion,
      promptVersion: prompt.version,
      status: 'success',
      latencyMs: completion.latencyMs,
      inputDigest: digest,
      requestSummary,
      responseRaw: completion.text,
    });

    return {
      source: 'ai',
      interpretation: payload.interpretation,
      adviceBodies: payload.adviceBodies,
      modelVersion: completion.modelVersion,
      promptVersion: prompt.version,
      cacheHit: false,
      status: 'success',
      reason: null,
    };
  }

  /**
   * T5.1 六入口之一：模型输出逐字段过 `ai_output` 场景。
   * 命中即返回第一条拦截结果；`ComplianceService.check` 已把每次命中写入 append-only 日志。
   */
  private async firstComplianceBlock(
    input: AiRewriteInput,
    output: AiOutput,
  ): Promise<ComplianceCheckView | null> {
    const fields = [
      { name: 'interpretation', text: output.interpretation },
      ...output.suggestions.map((suggestion, index) => ({
        name: `suggestions.${index}.body`,
        text: suggestion.body,
      })),
    ];
    for (const field of fields) {
      const check = await this.compliance.check({
        scene: 'ai_output',
        text: field.text,
        field: field.name,
        subjectType: 'ai_output',
        subjectId: input.assessmentSessionId,
        actorId: input.userId,
        clientType: 'app',
      });
      if (check.verdict === 'block') return check;
    }
    return null;
  }

  /** 送模型的结论段：只有维度、档位、分数与年龄段，不含作答明细与身份信息 */
  private conclusionSection(
    conclusion: ScoringResult,
    dimensions: string[],
    ageBand: AgeBand,
  ): string {
    const primary = conclusion.primary
      ? `${conclusion.primary.label}（${conclusion.primary.level}${conclusion.primary.basic ? '，基本是' : ''}）`
      : '未达判定阈值';
    const concurrent =
      conclusion.concurrent.length > 0
        ? conclusion.concurrent
            .map((item) => `${item.label}（${item.level === 'tendency' ? '倾向' : '是'}）`)
            .join('、')
        : '无';
    const scores = conclusion.dimensions
      .filter((item) => dimensions.includes(item.dimension))
      .map((item) => `${item.label} ${item.convertedScore.toFixed(1)}`)
      .join('，');
    return `主体质：${primary}\n兼夹倾向：${concurrent}\n相关维度分：${scores || '无'}\n年龄段：${ageBand}`;
  }

  private requestSummary(
    input: AiRewriteInput,
    dimensions: string[],
    ageBand: AgeBand,
    promptVersion: string,
  ): Prisma.InputJsonValue {
    const summary: Prisma.InputJsonValue = {
      dimensions: [...dimensions],
      ageBand,
      promptVersion,
      entryCodes: input.advice.map((entry) => entry.entryCode),
      adviceCount: input.advice.length,
    };
    return summary;
  }

  private async completeWithTimeout(request: LlmCompleteRequest): Promise<LlmCompleteResult> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new AiTimeoutError()), request.timeoutMs);
    });
    const call = this.provider.complete(request);
    // 超时后底层 promise 仍可能 reject：挂一个空 handler，避免 unhandledRejection
    void call.catch(() => undefined);
    try {
      return await Promise.race([call, timeout]);
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }
}

/** 提示词模板渲染：只替换白名单占位符，未知占位符写入时已被拒 */
export function renderUserTemplate(
  template: string,
  values: { conclusion: string; advice: string; ageBand: string },
): string {
  return template
    .replace(/\{\{\s*conclusion\s*\}\}/g, values.conclusion)
    .replace(/\{\{\s*advice\s*\}\}/g, values.advice)
    .replace(/\{\{\s*ageBand\s*\}\}/g, values.ageBand);
}

/** §8.2：3 秒硬上限；测试可用 LLM_TIMEOUT_MS 调小 */
export function llmTimeoutMs(): number {
  const raw = Number(process.env.LLM_TIMEOUT_MS);
  return Number.isFinite(raw) && raw >= 100 ? raw : 3000;
}
