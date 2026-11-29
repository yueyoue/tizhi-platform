import { LoggerService } from '@nestjs/common';
import pino from 'pino';

/** 结构化 JSON 日志（stdout 输出，供采集端消费） */
export class JsonLogger implements LoggerService {
  private readonly logger = pino({
    level: process.env['LOG_LEVEL'] ?? 'info',
    base: { service: 'api' },
  });

  log(message: unknown, context?: string): void {
    this.logger.info({ context }, String(message));
  }

  error(message: unknown, trace?: string, context?: string): void {
    this.logger.error({ context, trace }, String(message));
  }

  warn(message: unknown, context?: string): void {
    this.logger.warn({ context }, String(message));
  }

  debug(message: unknown, context?: string): void {
    this.logger.debug({ context }, String(message));
  }

  verbose(message: unknown, context?: string): void {
    this.logger.trace({ context }, String(message));
  }

  /** 业务侧结构化事件入口（T5.6 可观测扩展点） */
  event(name: string, payload: Record<string, unknown>): void {
    this.logger.info({ event: name, ...payload }, name);
  }
}
