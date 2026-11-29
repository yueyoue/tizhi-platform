import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { SmsService } from '../auth/sms.service';
import { AccountService, DeletionRequestView } from './account.service';
import {
  AccountExportDto,
  CancelDeletionResponseDto,
  cancelDeletionBodySchema,
  DeletionRequestDto,
  DeletionStatusResponseDto,
  parseAccountBody,
  requestDeletionBodySchema,
} from './dto/account.dto';

function toDeletionDto(view: DeletionRequestView): DeletionRequestDto {
  return {
    status: view.status,
    reason: view.reason,
    requestedAt: view.requestedAt.toISOString(),
    coolingOffUntil: view.coolingOffUntil.toISOString(),
    cancelledAt: view.cancelledAt ? view.cancelledAt.toISOString() : null,
    completedAt: view.completedAt ? view.completedAt.toISOString() : null,
  };
}

/**
 * 账号用户权利（T1.4，需求 §9.2）：查阅/复制（导出）、删除（注销含冷却期）、撤回注销。
 * 撤回同意走 /v1/consents/revoke（T1.3）；单次评测记录删除随 T2.4 记录接口提供。
 */
@ApiTags('account')
@Controller('account')
export class AccountController {
  constructor(
    private readonly accounts: AccountService,
    private readonly sms: SmsService,
  ) {}

  @Get('export')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '导出本人全量数据（查阅/复制权）' })
  @ApiOkResponse({ type: AccountExportDto })
  async export(@AuthUser() user: { userId: string }): Promise<AccountExportDto> {
    const data = await this.accounts.export(user.userId);
    return { exportedAt: data.exportedAt.toISOString(), sections: data.sections };
  }

  @Get('deletion')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '查询注销申请状态' })
  @ApiOkResponse({ type: DeletionStatusResponseDto })
  async deletionStatus(@AuthUser() user: { userId: string }): Promise<DeletionStatusResponseDto> {
    const item = await this.accounts.deletionStatus(user.userId);
    return { item: item ? toDeletionDto(item) : null };
  }

  @Post('deletion')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '申请注销（立即冻结登录，冷却期内可验证码撤回）' })
  @ApiOkResponse({ type: DeletionRequestDto })
  async requestDeletion(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
  ): Promise<DeletionRequestDto> {
    const { reason } = parseAccountBody(requestDeletionBodySchema, body ?? {});
    return toDeletionDto(await this.accounts.requestDeletion(user.userId, reason));
  }

  @Post('deletion/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '撤回注销（手机号 + 验证码；注销后无法登录，故不要求会话）' })
  @ApiOkResponse({ type: CancelDeletionResponseDto })
  async cancelDeletion(@Body() body: unknown): Promise<CancelDeletionResponseDto> {
    const { phone, code } = parseAccountBody(cancelDeletionBodySchema, body);
    await this.sms.verifyCode(phone, code);
    const userId = await this.accounts.findUserIdByPhone(phone);
    if (!userId) {
      throw new NotFoundException('该手机号未注册');
    }
    const result = await this.accounts.cancelDeletion(userId);
    return { ok: result.ok, coolingOffUntil: result.coolingOffUntil.toISOString() };
  }
}
