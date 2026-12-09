import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { QualificationsResponseDto } from './dto/qualifications-response.dto';
import { QualificationsService } from './qualifications.service';

/**
 * 关于页资质公示（§4.3.3 / §8 / A12）：公开可读，不挂鉴权守卫。
 * 与 `/v1/health`、`/v1/client/capabilities` 同属对外接口。
 */
@ApiTags('system')
@Controller('site')
export class QualificationsController {
  constructor(private readonly qualifications: QualificationsService) {}

  @Get('qualifications')
  @ApiOperation({ summary: '关于页资质公示（营业执照/食品经营许可/ICP/APP 备案/模型登记）' })
  @ApiOkResponse({ type: QualificationsResponseDto })
  get(): QualificationsResponseDto {
    return this.qualifications.get();
  }
}
