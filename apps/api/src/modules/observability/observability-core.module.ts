import { Module } from '@nestjs/common';

import { ErrorReporter } from './error-reporter';
import { RuntimeMetrics } from './runtime-metrics';

/**
 * 可观测核心 providers（T5.6）：错误上报端与指标采集端均为进程内单例。
 * 单独成模块导出，供全局异常过滤器（AppModule 上下文）与后台查询模块共享同一实例。
 */
@Module({
  providers: [ErrorReporter, RuntimeMetrics],
  exports: [ErrorReporter, RuntimeMetrics],
})
export class ObservabilityCoreModule {}
