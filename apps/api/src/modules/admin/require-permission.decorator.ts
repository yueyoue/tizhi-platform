import { SetMetadata } from '@nestjs/common';
import type { RbacAction, RbacResource } from '@tizhi/shared';

export const PERMISSION_METADATA = 'rbac:permission';

export interface RequiredPermission {
  resource: RbacResource;
  action: RbacAction;
}

/**
 * 标注接口所需权限位（配合 RbacGuard）。
 * 未标注时只要求「已分配后台角色」，用于 /v1/admin/me 这类自助接口。
 */
export function RequirePermission(resource: RbacResource, action: RbacAction) {
  return SetMetadata(PERMISSION_METADATA, { resource, action } satisfies RequiredPermission);
}
