/**
 * 后台 RBAC 权限目录（需求 §6.2 角色权限矩阵）。
 *
 * 纯常量 + 纯函数，API 与后台前端共用同一份，避免两端各写一套导致漂移。
 * 权限位只管「能不能做」；数据域（供货商只见自己的数据、健康字段级脱敏）由业务查询与服务端
 * 脱敏落地（供货商域随 T3，脱敏随 T1.6），本文件只用 SELF_SCOPED_ROLES / MASKED_HEALTH_ROLES 标注。
 */

/** 后台角色（与 Prisma 枚举 AdminRole 逐值一致） */
export const ADMIN_ROLES = [
  'platform_ops',
  'platform_cs',
  'platform_finance',
  'content_editor',
  'compliance_reviewer',
  'supplier',
  'system_admin',
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

/** 资源域：与需求 §6.2 六列 + 供货 + 系统 + 审计 */
export const RBAC_RESOURCES = [
  'product',
  'order',
  'health',
  'content',
  'compliance',
  'finance',
  'supply',
  // 用户基础信息（手机号等，出参一律服务端脱敏；健康内容仍走 health 权限）
  'user',
  'system',
  'audit',
] as const;

export type RbacResource = (typeof RBAC_RESOURCES)[number];

/** 动作：只读 / 读写 / 审核 / 配置 */
export const RBAC_ACTIONS = ['read', 'write', 'review', 'config'] as const;

export type RbacAction = (typeof RBAC_ACTIONS)[number];

export type Permission = `${RbacResource}:${RbacAction}`;

/**
 * 角色 → 权限（逐格对照 §6.2 矩阵）：
 * - 平台运营：商品读写、订单读写、健康脱敏只读、内容读写、合规只读；
 * - 平台客服：商品只读、订单读写、健康脱敏只读、内容只读；
 * - 平台财务：商品只读、订单只读、资金读写；
 * - 内容编辑：商品只读、内容读写（发布仍需审核）、合规只读；
 * - 合规审核：商品只读、内容审核、合规读写；
 * - 供货商：自己的供货商品/供货单、自己的结算单（self 数据域）；
 * - 系统管理员：各域配置 + 审计只读；健康数据一律无权（矩阵「无」）。
 */
export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  platform_ops: [
    'product:read',
    'product:write',
    'order:read',
    'order:write',
    'health:read',
    'content:read',
    'content:write',
    'compliance:read',
    // 后台用户列表只给基础信息（手机号已服务端脱敏）
    'user:read',
  ],
  platform_cs: [
    'product:read',
    'order:read',
    'order:write',
    'health:read',
    'content:read',
    'user:read',
  ],
  platform_finance: ['product:read', 'order:read', 'finance:read', 'finance:write'],
  content_editor: ['product:read', 'content:read', 'content:write', 'compliance:read'],
  compliance_reviewer: ['product:read', 'content:review', 'compliance:read', 'compliance:write'],
  supplier: ['supply:read', 'supply:write', 'finance:read'],
  system_admin: [
    'product:config',
    'order:config',
    'content:config',
    'compliance:config',
    'finance:config',
    'system:read',
    'system:config',
    'audit:read',
  ],
};

/** 数据域受限角色：只能访问自己的数据（供货商），查询需按 supplierId 过滤（T3） */
export const SELF_SCOPED_ROLES: readonly AdminRole[] = ['supplier'];

/** 健康数据只对运营/客服开放，且必须服务端脱敏（T1.6）；其余角色一律不可见 */
export const MASKED_HEALTH_ROLES: readonly AdminRole[] = ['platform_ops', 'platform_cs'];

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && (ADMIN_ROLES as readonly string[]).includes(value);
}

export function permissionsOf(role: AdminRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

/** 权限判定纯函数（守卫与后台前端菜单共用） */
export function can(role: AdminRole, resource: RbacResource, action: RbacAction): boolean {
  return ROLE_PERMISSIONS[role].includes(`${resource}:${action}`);
}
