import { Injectable } from '@nestjs/common';

/** 一条错误上报事件：只含请求上下文与对外安全信息，不复制请求体/健康原文/密钥 */
export interface ErrorEvent {
  id: string;
  timestamp: string;
  requestId?: string;
  method: string;
  path: string;
  statusCode: number;
  code: string;
  errorType: string;
  message: string;
  client?: string;
  userId?: string;
}

export type ErrorReportInput = Omit<ErrorEvent, 'id' | 'timestamp'> & { timestamp?: string };

export interface ErrorQuery {
  limit?: number;
  requestId?: string;
  code?: string;
}

/** 进程内最多保留 200 条错误（环形，新的在前），避免长时间运行内存增长 */
export const ERROR_REPORTER_CAPACITY = 200;

/**
 * 错误上报端（T5.6）：进程内环形缓冲 + 查询。
 *
 * 全局 HttpExceptionFilter 把 5xx 经 report() 写入，同时由 JsonLogger 输出结构化日志；
 * 生产可把这些日志直接接采集端，后台查询接口提供「人为抛错可在上报端查到」的验收路径。
 */
@Injectable()
export class ErrorReporter {
  private readonly events: ErrorEvent[] = [];
  private seq = 0;

  report(input: ErrorReportInput): ErrorEvent {
    const { timestamp, ...rest } = input;
    const event: ErrorEvent = {
      id: `err-${Date.now()}-${++this.seq}`,
      timestamp: timestamp ?? new Date().toISOString(),
      ...rest,
    };
    this.events.unshift(event);
    if (this.events.length > ERROR_REPORTER_CAPACITY) {
      this.events.length = ERROR_REPORTER_CAPACITY;
    }
    return event;
  }

  /** 按 requestId / code 过滤，新的在前，limit 限幅 1–200 */
  list(query: ErrorQuery = {}): ErrorEvent[] {
    const limit = Math.max(1, Math.min(ERROR_REPORTER_CAPACITY, query.limit ?? 50));
    return this.events
      .filter((event) => (query.requestId ? event.requestId === query.requestId : true))
      .filter((event) => (query.code ? event.code === query.code : true))
      .slice(0, limit);
  }

  count(): number {
    return this.events.length;
  }
}
