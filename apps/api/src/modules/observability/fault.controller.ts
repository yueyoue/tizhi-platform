import { Controller, Get, NotFoundException } from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';

/**
 * 可观测验收用故障注入端点（T5.6）：非生产环境可用。
 *
 * 人为抛出一个未捕获异常，由全局 HttpExceptionFilter 上报到 ErrorReporter；
 * 验收时用唯一 x-request-id 调用，再在后台上报端按 requestId 查到该事件。
 * 生产环境直接 404，不暴露故障触发面；不进 OpenAPI 契约。
 */
@Controller('system')
export class FaultInjectionController {
  @Get('fault')
  @ApiExcludeEndpoint()
  trigger(): never {
    if (process.env['NODE_ENV'] === 'production') {
      throw new NotFoundException();
    }
    throw new Error('人为抛错（T5.6 可观测验收）');
  }
}
