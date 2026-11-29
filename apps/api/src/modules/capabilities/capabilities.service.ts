import { Injectable } from '@nestjs/common';
import { ClientType } from '@tizhi/shared';

/** 端能力开关（小程序预留 §2.5-4）：按端返回功能开关，前端按开关渲染 */
export interface CapabilityFlags {
  assessment: boolean;
  aiReport: boolean;
  content: boolean;
  shop: boolean;
}

/**
 * 各端能力矩阵。小程序端预留关闭 aiReport / content
 * （易拒审功能，后期按审核结论调整，不改架构）。
 */
const CAPABILITIES: Record<ClientType, CapabilityFlags> = {
  android: { assessment: true, aiReport: true, content: true, shop: true },
  wxmini: { assessment: true, aiReport: false, content: false, shop: true },
  web: { assessment: true, aiReport: true, content: true, shop: false },
};

@Injectable()
export class CapabilitiesService {
  get(client: ClientType): { client: ClientType; capabilities: CapabilityFlags } {
    return { client, capabilities: CAPABILITIES[client] };
  }
}
