import { request } from './client';

export interface CapabilityFlags {
  assessment: boolean;
  aiReport: boolean;
  content: boolean;
  shop: boolean;
}

export interface CapabilitiesResponse {
  client: string;
  capabilities: CapabilityFlags;
}

/** 端能力开关（前端按开关渲染，小程序预留 §2.5-4） */
export function fetchCapabilities(): Promise<CapabilitiesResponse> {
  return request<CapabilitiesResponse>('/client/capabilities');
}
