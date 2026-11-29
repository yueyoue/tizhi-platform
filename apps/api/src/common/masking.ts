/**
 * 服务端脱敏（T1.6，需求 §6.2 脚注）。
 *
 * 规则：手机号保留前 3 后 4；姓名只留姓；收货地址保留到区/街道。
 * 一律在服务端出参处调用，前端任何接口都拿不到明文（验收：抓包断言响应无明文手机号）。
 * 纯函数，便于单测；幂等（对已打码的值原样返回，避免二次打码成 `1*******4`）。
 */

const MASK = '****';

/** 手机号脱敏：13800001234 → 138****1234；长度不足 7 位整体打码 */
export function maskPhone(phone: string): string {
  const value = phone.trim();
  if (value.includes('*')) {
    return value;
  }
  if (value.length <= 7) {
    return '*'.repeat(value.length);
  }
  return `${value.slice(0, 3)}${MASK}${value.slice(-4)}`;
}

/** 姓名脱敏：张三 → 张*；单字姓名原样返回（无法在不暴露的前提下再脱敏） */
export function maskName(name: string): string {
  const value = name.trim();
  if (value.length <= 1) {
    return value;
  }
  return `${value.slice(0, 1)}${'*'.repeat(value.length - 1)}`;
}

/** 行政区划关键字：命中即在此截断（区/县/镇/乡/街道） */
const ADDRESS_LEVEL = /[区县镇乡]|街道/;

/**
 * 地址脱敏：北京市朝阳区建国路88号 → 北京市朝阳区***（保留到区/街道）。
 * 未命中区划关键字时退化为「前 6 字 + ***」，宁可更短也不泄露门牌。
 */
export function maskAddress(address: string): string {
  const value = address.trim();
  if (value.includes('*')) {
    return value;
  }
  const match = ADDRESS_LEVEL.exec(value);
  if (match) {
    return `${value.slice(0, match.index + match[0].length)}***`;
  }
  return `${value.slice(0, Math.min(6, value.length))}***`;
}

/** 按类型批量打码（后台列表等 map 场景用） */
export function maskPhoneList(phones: readonly string[]): string[] {
  return phones.map(maskPhone);
}
