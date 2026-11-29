import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard, RequestWithUser } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { AgreementView, ConsentService, ConsentStatusView } from './consent.service';
import {
  AgreementDto,
  AgreementsResponseDto,
  ConsentStatusItemDto,
  ConsentStatusResponseDto,
  grantConsentBodySchema,
  parseConsentBody,
  RevokeConsentResponseDto,
  revokeConsentBodySchema,
} from './dto/consent.dto';

/** 请求附带端与来源信息（同意留痕用；不采集无关设备标识） */
interface ConsentRequest extends RequestWithUser {
  ip?: string;
  client?: string;
}

function toAgreementDto(view: AgreementView): AgreementDto {
  return {
    code: view.code,
    version: view.version,
    title: view.title,
    requiresSeparateConsent: view.requiresSeparateConsent,
    effectiveAt: view.effectiveAt.toISOString(),
  };
}

function toStatusDto(view: ConsentStatusView): ConsentStatusItemDto {
  return {
    ...toAgreementDto(view),
    status: view.status,
    consentedVersion: view.consentedVersion,
    consentedAt: view.consentedAt ? view.consentedAt.toISOString() : null,
  };
}

/**
 * 协议与同意（T1.3，需求 9.1 / 4.7-3）。
 * 清单公开（首启弹窗需在登录前拿到当前版本）；同意/撤回/状态均需登录。
 */
@ApiTags('consent')
@Controller('consents')
export class ConsentController {
  constructor(private readonly consents: ConsentService) {}

  @Get('agreements')
  @ApiOperation({ summary: '当前生效协议清单（首启弹窗用；公开接口）' })
  @ApiOkResponse({ type: AgreementsResponseDto })
  async agreements(): Promise<AgreementsResponseDto> {
    const items = await this.consents.listEffectiveAgreements();
    return { items: items.map(toAgreementDto) };
  }

  @Get('status')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '当前用户各协议的同意状态' })
  @ApiOkResponse({ type: ConsentStatusResponseDto })
  async status(@AuthUser() user: { userId: string }): Promise<ConsentStatusResponseDto> {
    const items = await this.consents.status(user.userId);
    return { items: items.map(toStatusDto) };
  }

  @Post('grant')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '授予同意（健康数据必须单独提交，不得与其他协议打包）' })
  @ApiOkResponse({ type: ConsentStatusResponseDto })
  async grant(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: ConsentRequest,
  ): Promise<ConsentStatusResponseDto> {
    const { items } = parseConsentBody(grantConsentBodySchema, body);
    const userAgent = req.headers['user-agent'];
    const updated = await this.consents.grant(user.userId, items, {
      client: req.client,
      ip: req.ip,
      userAgent: typeof userAgent === 'string' ? userAgent : undefined,
    });
    return { items: updated.map(toStatusDto) };
  }

  @Post('revoke')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '撤回同意（只置撤回时间，历史留痕不删除）' })
  @ApiOkResponse({ type: RevokeConsentResponseDto })
  async revoke(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
  ): Promise<RevokeConsentResponseDto> {
    const { code } = parseConsentBody(revokeConsentBodySchema, body);
    return this.consents.revoke(user.userId, code);
  }
}
