import { Injectable } from '@nestjs/common';

import { MetricsSnapshot, RequestRecord, summarizeRequests } from './observability-core';

/** 请求记录环形容量：2000 条足够覆盖近窗，避免长时间运行内存增长 */
export const RUNTIME_METRICS_CAPACITY = 2000;

/** 运行时关键指标采集端（T5.6）：记录请求完成情况，按需聚合快照 */
@Injectable()
export class RuntimeMetrics {
  private readonly records: RequestRecord[] = [];

  record(record: RequestRecord): void {
    this.records.push(record);
    if (this.records.length > RUNTIME_METRICS_CAPACITY) {
      this.records.shift();
    }
  }

  snapshot(generatedAt: string = new Date().toISOString()): MetricsSnapshot {
    return summarizeRequests(this.records, generatedAt);
  }
}
