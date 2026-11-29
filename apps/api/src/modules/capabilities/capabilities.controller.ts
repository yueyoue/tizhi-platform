import { Controller, Get, Req } from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ClientTypes } from '@tizhi/shared';

import { RequestWithClient } from '../../common/client-context.middleware';
import { CapabilitiesService } from './capabilities.service';
import { CapabilitiesResponseDto } from './dto/capabilities-response.dto';

@ApiTags('client')
@Controller('client')
export class CapabilitiesController {
  constructor(private readonly capabilities: CapabilitiesService) {}

  @Get('capabilities')
  @ApiOperation({ summary: '端能力开关（按 x-client 返回）' })
  @ApiHeader({ name: 'x-client', required: false, enum: ClientTypes })
  @ApiOkResponse({ type: CapabilitiesResponseDto })
  get(@Req() req: RequestWithClient): CapabilitiesResponseDto {
    return this.capabilities.get(req.client);
  }
}
