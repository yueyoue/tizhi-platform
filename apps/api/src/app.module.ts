import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { HttpExceptionFilter } from './common/http-exception.filter';
import { JsonLogger } from './common/json-logger';
import { AuthModule } from './modules/auth/auth.module';
import { CapabilitiesModule } from './modules/capabilities/capabilities.module';
import { ConsentModule } from './modules/consent/consent.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [HealthModule, CapabilitiesModule, AuthModule, ConsentModule],
  providers: [JsonLogger, { provide: APP_FILTER, useClass: HttpExceptionFilter }],
})
export class AppModule {}
