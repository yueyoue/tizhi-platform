import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PrivacyPolicyResponseDto } from './dto/privacy-policy-response.dto';
import { PrivacyPolicyService } from './privacy-policy.service';

/**
 * 隐私政策与 SDK 清单（§4.7-3 / §9 / A9）：公开可读，未登录可查看。
 * 版本与 `privacy_policy` 协议版本对齐，首启同意弹窗可直接引用本接口文案。
 */
@ApiTags('system')
@Controller('site')
export class PrivacyPolicyController {
  constructor(private readonly privacyPolicy: PrivacyPolicyService) {}

  @Get('privacy-policy')
  @ApiOperation({ summary: '隐私政策页与 SDK 清单（公开只读）' })
  @ApiOkResponse({ type: PrivacyPolicyResponseDto })
  get(): PrivacyPolicyResponseDto {
    return this.privacyPolicy.get();
  }
}
