export type LogisticsStatus = 'shipped' | 'in_transit' | 'delivered' | 'returned';

export interface LogisticsEvent {
  /** ISO 时间 */
  at: string;
  description: string;
  location?: string | null;
}

export interface LogisticsTracking {
  status: LogisticsStatus;
  events: LogisticsEvent[];
}

export interface TrackInput {
  carrier: string;
  trackingNo: string;
}

/** 物流查询抽象（T3.7，需求 §4.3.1 发货）：真实通道（快递100/快递鸟等）后续替换实现 */
export interface LogisticsProvider {
  readonly name: string;
  track(input: TrackInput): Promise<LogisticsTracking>;
}

export const LOGISTICS_PROVIDER = 'LOGISTICS_PROVIDER';

/**
 * Mock 物流通道：返回确定性事件流，不访问外网。
 * 事件时间相对「6 小时前」起算，保证前端每次查询都能看到完整轨迹；状态固定为运输中，
 * 真实通道接入后再按承运商返回 delivered/returned 等状态。
 */
export class MockLogisticsProvider implements LogisticsProvider {
  readonly name = 'mock';

  async track(input: TrackInput): Promise<LogisticsTracking> {
    const base = new Date(Date.now() - 6 * 3_600_000);
    const at = (minutes: number) => new Date(base.getTime() + minutes * 60_000).toISOString();
    return {
      status: 'in_transit',
      events: [
        { at: at(0), description: `包裹已揽收（${input.carrier}）`, location: '发件地分拨中心' },
        { at: at(120), description: '已发出，下一站转运中心', location: '发件地分拨中心' },
        { at: at(300), description: '运输中', location: '目的地转运中心' },
      ],
    };
  }
}
