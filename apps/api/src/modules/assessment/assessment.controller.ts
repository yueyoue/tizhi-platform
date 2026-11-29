import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { HealthConsentGuard } from '../consent/health-consent.guard';
import { AssessmentService, AssessmentSessionView, SubmitOutcome } from './assessment.service';
import {
  AssessmentResultDto,
  AssessmentSessionDto,
  parseAssessmentBody,
} from './dto/assessment.dto';

function toSessionDto(view: AssessmentSessionView): AssessmentSessionDto {
  return {
    id: view.id,
    status: view.status,
    version: view.version,
    questionCount: view.questionCount,
    answeredCount: view.answeredCount,
    answeredSeqs: view.answeredSeqs,
    answers: view.answers,
    createdAt: view.createdAt.toISOString(),
    updatedAt: view.updatedAt.toISOString(),
    submittedAt: view.submittedAt ? view.submittedAt.toISOString() : null,
  };
}

function toResultDto(outcome: SubmitOutcome): AssessmentResultDto {
  return {
    sessionId: outcome.sessionId,
    status: outcome.status,
    submittedAt: outcome.submittedAt ? outcome.submittedAt.toISOString() : null,
    result: outcome.result as unknown as Record<string, unknown>,
    conclusion: outcome.result.conclusion,
  };
}

/**
 * 评测会话（T2.4）：创建 → 分屏保存 → 提交 → 读结果。
 *
 * 健康数据敏感（§9.1）：全部接口要求登录态 + 健康数据单独同意（未同意 403）；
 * 只能访问本人会话；提交后结果冻结，重复提交返回同一结果。
 */
@ApiTags('assessment')
@Controller('assessments')
@UseGuards(AccessTokenGuard, HealthConsentGuard)
export class AssessmentController {
  constructor(private readonly assessments: AssessmentService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: '创建评测会话（锁定当前量表版本）' })
  @ApiOkResponse({ type: AssessmentSessionDto })
  async create(@AuthUser() user: { userId: string }): Promise<AssessmentSessionDto> {
    return toSessionDto(await this.assessments.create(user.userId));
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: '会话详情（含已作答与进度）' })
  @ApiOkResponse({ type: AssessmentSessionDto })
  async detail(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
  ): Promise<AssessmentSessionDto> {
    return toSessionDto(await this.assessments.detail(user.userId, id));
  }

  @Put(':id/answers')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '分屏保存作答（按题序合并；已提交 409）' })
  @ApiOkResponse({ type: AssessmentSessionDto })
  async saveAnswers(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<AssessmentSessionDto> {
    const { answers } = parseAssessmentBody(body);
    return toSessionDto(await this.assessments.saveAnswers(user.userId, id, answers));
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '提交并判定（缺项 400；重复提交返回同一结果）' })
  @ApiOkResponse({ type: AssessmentResultDto })
  async submit(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
  ): Promise<AssessmentResultDto> {
    return toResultDto(await this.assessments.submit(user.userId, id));
  }

  @Get(':id/result')
  @ApiBearerAuth()
  @ApiOperation({ summary: '读取已冻结的判定结果（未提交 404）' })
  @ApiOkResponse({ type: AssessmentResultDto })
  async result(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
  ): Promise<AssessmentResultDto> {
    return toResultDto(await this.assessments.result(user.userId, id));
  }
}
