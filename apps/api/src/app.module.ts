import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { HttpExceptionFilter } from './common/http-exception.filter';
import { JsonLogger } from './common/json-logger';
import { CapabilitiesModule } from './modules/capabilities/capabilities.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [HealthModule, CapabilitiesModule],
  providers: [JsonLogger, { provide: APP_FILTER, useClass: HttpExceptionFilter }],
})
export class AppModule {}
