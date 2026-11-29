import { request } from './client';

// ---------- 量表（只读） ----------

export interface ScaleVersion {
  code: string;
  version: string;
  status: string;
  placeholder: boolean;
  checksum: string;
  questionCount: number;
  note: string | null;
  publishedAt: string | null;
}

export interface ScaleOption {
  value: number;
  label: string;
}

export interface ScaleQuestion {
  seq: number;
  dimension: string;
  reverse: boolean;
  stem: string;
  options: ScaleOption[];
}

export interface ScaleVersionDetail extends ScaleVersion {
  questions: ScaleQuestion[];
}

export function fetchScaleVersions(): Promise<{ items: ScaleVersion[] }> {
  return request<{ items: ScaleVersion[] }>('/admin/scale/versions');
}

export function fetchScaleVersion(version: string): Promise<ScaleVersionDetail> {
  return request<ScaleVersionDetail>(`/admin/scale/versions/${encodeURIComponent(version)}`);
}

// ---------- 标签映射 ----------

export interface LabelItem {
  seq: number;
  dimension: string;
  phraseCode: string;
  labelText: string;
}

export interface LabelGroup {
  bodyPart: string;
  bodyPartLabel: string;
  total: number;
  truncated: boolean;
  items: LabelItem[];
}

export interface LabelMapping extends LabelItem {
  bodyPart: string;
  bodyPartLabel: string;
}

export interface LabelPhrase {
  code: string;
  text: string;
}

export interface LabelUpdateResponse {
  before: LabelMapping | null;
  after: LabelMapping;
}

export function fetchLabelGroups(): Promise<{ groups: LabelGroup[] }> {
  return request<{ groups: LabelGroup[] }>('/admin/scale/labels');
}

export function fetchLabelPhrases(): Promise<{ items: LabelPhrase[] }> {
  return request<{ items: LabelPhrase[] }>('/admin/scale/phrases');
}

export function updateQuestionLabel(
  seq: number,
  body: { bodyPart: string; phraseCode: string },
): Promise<LabelUpdateResponse> {
  return request<LabelUpdateResponse>(`/admin/scale/questions/${seq}/label`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

// ---------- 建议库 ----------

export interface AdviceVersion {
  version: string;
  status: string;
  note: string | null;
  entryCount: number;
  publishedAt: string | null;
}

export interface AdviceFood {
  code: string;
  name: string;
  category: string | null;
}

export interface AdviceEntry {
  id: string;
  entryCode: string;
  partition: string;
  title: string;
  body: string;
  foods: AdviceFood[];
  suitableDimensions: string[];
  sortOrder: number;
}

export interface AdviceVersionDetail {
  version: string;
  status: string;
  entries: AdviceEntry[];
}

export function fetchAdviceVersions(): Promise<{ items: AdviceVersion[] }> {
  return request<{ items: AdviceVersion[] }>('/admin/advice/versions');
}

export function fetchAdviceVersion(version: string): Promise<AdviceVersionDetail> {
  return request<AdviceVersionDetail>(`/admin/advice/versions/${encodeURIComponent(version)}`);
}

export function publishAdviceVersion(version: string): Promise<AdviceVersion> {
  return request<AdviceVersion>(`/admin/advice/versions/${encodeURIComponent(version)}/publish`, {
    method: 'POST',
  });
}

// ---------- 报告快照检索（health:read） ----------

export interface AdminReport {
  id: string;
  assessmentSessionId: string;
  userId: string;
  userPhoneMasked: string | null;
  scaleVersion: string;
  mappingVersion: string;
  adviceVersion: string;
  templateVersion: string;
  aiModelVersion: string | null;
  promptVersion: string | null;
  generatedAt: string;
  createdAt: string;
}

export interface AdminReportDetail extends AdminReport {
  html: string;
  conclusion: Record<string, unknown>;
}

export interface AdminReportQuery {
  userId?: string;
  sessionId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

export function fetchAdminReports(
  query: AdminReportQuery,
): Promise<{ items: AdminReport[]; total: number }> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
  const suffix = params.toString();
  return request<{ items: AdminReport[]; total: number }>(
    `/admin/reports${suffix ? `?${suffix}` : ''}`,
  );
}

export function fetchAdminReport(id: string): Promise<AdminReportDetail> {
  return request<AdminReportDetail>(`/admin/reports/${encodeURIComponent(id)}`);
}
