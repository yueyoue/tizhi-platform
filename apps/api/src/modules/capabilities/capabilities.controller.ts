import { Controller, Get, Req } from '@nestjs/common';
import { ClientType } from '@tizhi/shared';

import { RequestWithClient } from '../../common/client-context.middleware';
import { CapabilitiesService, CapabilityFlags } from './capabilities.service';

@Controller('client')
export class CapabilitiesController {
  constructor(private readonly capabilities: CapabilitiesService) {}

  @Get('capabilities')
  get(@Req() req: RequestWithClient): { client: ClientType; capabilities: CapabilityFlags } {
    return this.capabilities.get(req.client);
  }
}
