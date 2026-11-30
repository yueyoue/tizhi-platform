/**
 * 商品表单的纯函数工具（T3.1-B）。
 *
 * 三条服务端口径在这里前置成前端约束，减少无效请求：
 * - 属性键只能是 12 个白名单键（服务端 PRODUCT_ATTRIBUTE_KEYS，自由字段 400）；
 * - 金额一律整数「分」，表单用「元」输入、换算后提交（S1：价格服务端唯一写入口）；
 * - 图片只收 JPEG/PNG/WebP 且 ≤5MB（S6：服务端仍二次校验类型 + 魔数 + 大小）。
 */

export const PRODUCT_ATTRIBUTE_FIELDS = [
  { key: 'ingredients', label: '主要成分' },
  { key: 'ingredients_list', label: '配料表' },
  { key: 'net_weight', label: '净含量' },
  { key: 'spec', label: '规格' },
  { key: 'process', label: '加工工艺' },
  { key: 'taste', label: '口感' },
  { key: 'usage', label: '食用方法' },
  { key: 'suitable_for', label: '适宜人群' },
  { key: 'storage', label: '贮存条件' },
  { key: 'shelf_life', label: '保质期' },
  { key: 'origin', label: '产地' },
  { key: 'test_report_no', label: '检测报告编号' },
] as const;

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** 分 → 元（表单展示，保留两位小数） */
export function centsToYuan(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

/** 元 → 分（提交前校验：必须是合法非负金额，避免浮点误差落库） */
export function yuanToCents(yuan: number | null | undefined, field = '金额'): number {
  if (yuan === null || yuan === undefined || Number.isNaN(yuan)) {
    throw new Error(`${field}不能为空`);
  }
  const cents = Math.round(yuan * 100);
  if (!Number.isInteger(cents) || cents < 0) {
    throw new Error(`${field}必须是不小于 0 的金额`);
  }
  return cents;
}

/** 分 → 展示用金额（列表/表格） */
export function formatCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) {
    return '—';
  }
  return `¥${(cents / 100).toFixed(2)}`;
}

/** 图片前端预检：类型 / 大小 / 空文件；返回错误文案，通过返回 null */
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return `不支持的图片类型 ${file.type || '未知'}（仅 JPEG / PNG / WebP）`;
  }
  if (file.size === 0) {
    return '图片是空文件，请重新选择';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `图片 ${(file.size / 1024 / 1024).toFixed(2)}MB 超过 5MB 上限`;
  }
  return null;
}

/** 读文件为 Base64（去掉 data URL 前缀，只留 payload） */
export function readFileAsBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      if (comma < 0) {
        reject(new Error('图片读取失败'));
        return;
      }
      resolve(result.slice(comma + 1));
    };
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.readAsDataURL(file);
  });
}

/** 只收集白名单键里的非空值（空串不落库，避免无意义覆盖） */
export function collectAttributes(
  values: Record<string, string | undefined> | undefined,
): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const field of PRODUCT_ATTRIBUTE_FIELDS) {
    const value = values?.[field.key]?.trim();
    if (value) {
      attributes[field.key] = value;
    }
  }
  return attributes;
}
