import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AssessmentStatus, Prisma } from '@prisma/client';
import { scoreScale, type AnswerSheet, type ScoringResult } from '@tizhi/shared';

import { PrismaService } from '../../common/prisma.service';
import { SCALE_CODE } from '../scale/scale-checksum';

export interface AssessmentSessionView {
  id: string;
  status: AssessmentStatus;
  version: string;
  questionCount: number;
  answeredCount: number;
  answeredSeqs: number[];
  answers: Record<number, number>;
  createdAt: Date;
  updatedAt: Date;
  submittedAt: Date | null;
}

export interface SubmitOutcome {
  sessionId: string;
  status: AssessmentStatus;
  submittedAt: Date | null;
  result: ScoringResult;
}

/** 作答 JSON → 题序:分值（忽略脏数据，校验在保存时已做） */
export function parseAnswerJson(raw: unknown): Record<number, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const result: Record<number, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const seq = Number(key);
    if (Number.isInteger(seq) && typeof value === 'number') {
      result[seq] = value;
    }
  }
  return result;
}

function sortedSeqs(answers: Record<number, number>): number[] {
  return Object.keys(answers)
    .map(Number)
    .sort((a, b) => a - b);
}

/**
 * 评测会话（T2.4，需求 §4.1.4 分屏作答 / §4.1.6 判定）。
 *
 * 约束：
 * - 健康数据：接口层由 HealthConsentGuard 把关（未单独同意 → 403），本服务不做权限判断；
 * - 只能访问本人会话，他人会话一律 404（不泄露存在性）；
 * - 提交后结果冻结：重复提交直接返回已存结果（幂等，验收「重放同请求返回同一结果」）；
 * - 未答完不允许提交：400 并给出缺失题序（验收「缺项提交 400」）。
 */
@Injectable()
export class AssessmentService {
  constructor(private readonly prisma: PrismaService) {}

  /** 当前生效量表（含题目，用于计分与题序校验） */
  private async currentScale() {
    const version = await this.prisma.scaleVersion.findFirst({
      where: { code: SCALE_CODE, status: 'published' },
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        version: true,
        questionCount: true,
        questions: {
          orderBy: { seq: 'asc' },
          select: { seq: true, dimension: true, reverse: true },
        },
      },
    });
    if (!version) {
      throw new NotFoundException('尚未发布量表配置');
    }
    return version;
  }

  private async getOwned(userId: string, id: string) {
    const session = await this.prisma.assessmentSession.findUnique({
      where: { id },
      include: { version: { select: { version: true, questionCount: true } } },
    });
    if (!session || session.userId !== userId) {
      throw new NotFoundException('评测会话不存在');
    }
    return session;
  }

  private toView(session: {
    id: string;
    status: AssessmentStatus;
    answers: unknown;
    createdAt: Date;
    updatedAt: Date;
    submittedAt: Date | null;
    version: { version: string; questionCount: number };
  }): AssessmentSessionView {
    const answers = parseAnswerJson(session.answers);
    return {
      id: session.id,
      status: session.status,
      version: session.version.version,
      questionCount: session.version.questionCount,
      answeredCount: Object.keys(answers).length,
      answeredSeqs: sortedSeqs(answers),
      answers,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      submittedAt: session.submittedAt,
    };
  }

  /** 创建会话：锁定当前量表版本（题序与计分依据随版本冻结） */
  async create(userId: string): Promise<AssessmentSessionView> {
    const scale = await this.currentScale();
    const created = await this.prisma.assessmentSession.create({
      data: { userId, versionId: scale.id },
      include: { version: { select: { version: true, questionCount: true } } },
    });
    return this.toView(created);
  }

  async detail(userId: string, id: string): Promise<AssessmentSessionView> {
    return this.toView(await this.getOwned(userId, id));
  }

  /** 分屏保存：按题序合并（同一题重复提交即覆盖），已提交会话 409 */
  async saveAnswers(
    userId: string,
    id: string,
    items: { seq: number; value: number }[],
  ): Promise<AssessmentSessionView> {
    const session = await this.getOwned(userId, id);
    if (session.status === 'submitted') {
      throw new ConflictException('会话已提交，不能再修改作答');
    }

    const questions = await this.prisma.scaleQuestion.findMany({
      where: { versionId: session.versionId },
      select: { seq: true },
    });
    const validSeqs = new Set(questions.map((question) => question.seq));
    const invalid = items.filter((item) => !validSeqs.has(item.seq)).map((item) => item.seq);
    if (invalid.length > 0) {
      throw new BadRequestException(`题序不属于当前量表：${invalid.join(',')}`);
    }

    const merged = { ...parseAnswerJson(session.answers) };
    for (const item of items) {
      merged[item.seq] = item.value;
    }

    const updated = await this.prisma.assessmentSession.update({
      where: { id },
      data: { answers: merged as Prisma.InputJsonValue },
      include: { version: { select: { version: true, questionCount: true } } },
    });
    return this.toView(updated);
  }

  /**
   * 提交：未答完 → 400（带缺失题序）；已提交 → 返回已冻结结果（幂等，不重算）。
   * 并发双提交用条件更新兜底：只有 in_progress 的那次能写入，另一次读回已存结果。
   */
  async submit(userId: string, id: string): Promise<SubmitOutcome> {
    const session = await this.getOwned(userId, id);
    if (session.status === 'submitted' && session.result) {
      return {
        sessionId: session.id,
        status: session.status,
        submittedAt: session.submittedAt,
        result: session.result as unknown as ScoringResult,
      };
    }

    const scale = await this.currentScale();
    if (scale.id !== session.versionId) {
      throw new ConflictException('量表版本已更新，请重新创建评测会话');
    }

    const answers = parseAnswerJson(session.answers) as AnswerSheet;
    const scored = scoreScale(scale.questions, answers);
    if (!scored.complete) {
      throw new BadRequestException(`作答未完成，缺少题序：${scored.missingSeqs.join(',')}`);
    }

    const submittedAt = new Date();
    const updated = await this.prisma.assessmentSession.updateMany({
      where: { id, userId, status: 'in_progress' },
      data: {
        status: 'submitted',
        result: scored as unknown as Prisma.InputJsonValue,
        submittedAt,
      },
    });

    if (updated.count === 0) {
      const reloaded = await this.getOwned(userId, id);
      if (reloaded.status === 'submitted' && reloaded.result) {
        return {
          sessionId: reloaded.id,
          status: reloaded.status,
          submittedAt: reloaded.submittedAt,
          result: reloaded.result as unknown as ScoringResult,
        };
      }
      throw new ConflictException('会话状态异常，请重试');
    }

    return { sessionId: id, status: 'submitted', submittedAt, result: scored };
  }

  /** 读取已冻结的判定结果（未提交 → 404） */
  async result(userId: string, id: string): Promise<SubmitOutcome> {
    const session = await this.getOwned(userId, id);
    if (session.status !== 'submitted' || !session.result) {
      throw new NotFoundException('结果尚未生成，请先完成作答并提交');
    }
    return {
      sessionId: session.id,
      status: session.status,
      submittedAt: session.submittedAt,
      result: session.result as unknown as ScoringResult,
    };
  }
}
