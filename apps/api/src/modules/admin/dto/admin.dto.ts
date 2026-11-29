import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { ADMIN_ROLES } from '@tizhi/shared';
import { z } from 'zod';

/** 指派/变更/撤销后台角色（role=null 表示撤销） */
export const setRoleBodySchema = z.object({ role: z.enum(ADMIN_ROLES).nullable() });

export const auditQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  resource: z.string().max(32).optional(),
  actorId: z.string().max(64).optional(),
  result: z.enum(['success', 'denied']).optional(),
});

export type SetRoleBody = z.infer<typeof setRoleBodySchema>;
export type AuditQueryInput = z.infer<typeof auditQuerySchema>;

/** zod 解析请求体/查询串，失败抛 400（统一错误体 VALIDATION_ERROR） */
export function parseAdminBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class AdminMeDto {
  @ApiProperty({ description: '当前登录用户 ID' })
  userId!: string;

  @ApiProperty({ description: '后台角色', enum: ADMIN_ROLES })
  role!: string;

  @ApiProperty({ description: '该角色的权限位（resource:action）', type: [String] })
  permissions!: string[];
}

export class RolePolicyDto {
  @ApiProperty({ description: '角色', enum: ADMIN_ROLES })
  role!: string;

  @ApiProperty({ description: '权限位（resource:action）', type: [String] })
  permissions!: string[];
}

export class RolesResponseDto {
  @ApiProperty({ type: [RolePolicyDto] })
  items!: RolePolicyDto[];
}

export class RoleAssignmentResponseDto {
  @ApiProperty({ description: '被指派的用户 ID' })
  userId!: string;

  @ApiProperty({ description: '角色（撤销后为 null）', type: String, nullable: true })
  role!: string | null;
}

export class AuditLogDto {
  @ApiProperty({ description: '日志 ID' })
  id!: string;

  @ApiProperty({ description: '操作人 user_id（系统操作可为 null）', type: String, nullable: true })
  actorId!: string | null;

  @ApiProperty({ description: '操作人角色（未分配角色为 null）', type: String, nullable: true })
  actorRole!: string | null;

  @ApiProperty({
    description: '动作（resource.action 或 admin.access）',
    example: 'system.role.assign',
  })
  action!: string;

  @ApiProperty({ description: '资源域', example: 'system' })
  resource!: string;

  @ApiProperty({ description: '资源 ID（如被指派用户 ID）', type: String, nullable: true })
  resourceId!: string | null;

  @ApiProperty({ description: '结果', enum: ['success', 'denied'] })
  result!: string;

  @ApiProperty({ description: 'HTTP 方法', example: 'PUT' })
  method!: string;

  @ApiProperty({ description: '请求路径', example: '/v1/admin/users/u1/role' })
  path!: string;

  @ApiProperty({ description: '来源 IP', type: String, nullable: true })
  ip!: string | null;

  @ApiProperty({ description: 'User-Agent', type: String, nullable: true })
  userAgent!: string | null;

  @ApiProperty({
    description: '变更前值（JSON，可为 null）',
    type: 'object',
    additionalProperties: true,
    nullable: true,
  })
  before!: unknown;

  @ApiProperty({
    description: '变更后值（JSON，可为 null）',
    type: 'object',
    additionalProperties: true,
    nullable: true,
  })
  after!: unknown;

  @ApiProperty({ description: '时间（ISO8601）' })
  createdAt!: string;
}

export class AuditLogListDto {
  @ApiProperty({ type: [AuditLogDto] })
  items!: AuditLogDto[];

  @ApiProperty({ description: '命中总数（分页前）' })
  total!: number;
}

/** 后台用户列表查询（分页） */
export const userQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type UserQueryInput = z.infer<typeof userQuerySchema>;

export class AdminUserDto {
  @ApiProperty({ description: '用户内部 ID' })
  userId!: string;

  @ApiProperty({
    description: '脱敏手机号（保留前 3 后 4，服务端脱敏，无 phone 身份为 null）',
    type: String,
    nullable: true,
    example: '138****1234',
  })
  phoneMasked!: string | null;

  @ApiProperty({ description: '身份提供方列表', type: [String], example: ['phone'] })
  providers!: string[];

  @ApiProperty({ description: '注册时间（ISO8601）' })
  createdAt!: string;

  @ApiProperty({ description: '是否已注销', example: false })
  deleted!: boolean;
}

export class AdminUserListDto {
  @ApiProperty({ type: [AdminUserDto] })
  items!: AdminUserDto[];

  @ApiProperty({ description: '命中总数（分页前）' })
  total!: number;
}
