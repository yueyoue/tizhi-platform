/* tslint:disable */
/* eslint-disable */
/**
 * 
 * @export
 * @interface AccountExportDto
 */
export interface AccountExportDto {
    /**
     * 导出时间（ISO8601）
     * @type {string}
     * @memberof AccountExportDto
     */
    exportedAt: string;
    /**
     * 按数据域组织的全量数据：profile / identities / sessions / consents / deletionRequests；健康与评测数据域（T2.4 建表后）并入同一 sections，不另开接口。会话域不含 refresh 令牌哈希。
     * @type {{ [key: string]: any; }}
     * @memberof AccountExportDto
     */
    sections: { [key: string]: any; };
}
/**
 * 
 * @export
 * @interface AdminMeDto
 */
export interface AdminMeDto {
    /**
     * 当前登录用户 ID
     * @type {string}
     * @memberof AdminMeDto
     */
    userId: string;
    /**
     * 后台角色
     * @type {string}
     * @memberof AdminMeDto
     */
    role: AdminMeDtoRoleEnum;
    /**
     * 该角色的权限位（resource:action）
     * @type {Array<string>}
     * @memberof AdminMeDto
     */
    permissions: Array<string>;
}


/**
 * @export
 */
export const AdminMeDtoRoleEnum = {
    PlatformOps: 'platform_ops',
    PlatformCs: 'platform_cs',
    PlatformFinance: 'platform_finance',
    ContentEditor: 'content_editor',
    ComplianceReviewer: 'compliance_reviewer',
    Supplier: 'supplier',
    SystemAdmin: 'system_admin'
} as const;
export type AdminMeDtoRoleEnum = typeof AdminMeDtoRoleEnum[keyof typeof AdminMeDtoRoleEnum];

/**
 * 
 * @export
 * @interface AdminReportDetailDto
 */
export interface AdminReportDetailDto {
    /**
     * 快照 ID
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    id: string;
    /**
     * 评测会话 ID
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    assessmentSessionId: string;
    /**
     * 用户 ID（内部标识）
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    userId: string;
    /**
     * 用户手机号（服务端脱敏；无手机号身份为 null）
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    userPhoneMasked: string | null;
    /**
     * 量表版本
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    scaleVersion: string;
    /**
     * 映射版本（量表版本 + 映射指纹）
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    mappingVersion: string;
    /**
     * 建议库版本
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    adviceVersion: string;
    /**
     * 模板版本
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    templateVersion: string;
    /**
     * AI 模型版本
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    aiModelVersion: string | null;
    /**
     * 提示词版本
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    promptVersion: string | null;
    /**
     * 生成时间（ISO8601）
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    generatedAt: string;
    /**
     * 落库时间（ISO8601）
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    createdAt: string;
    /**
     * 渲染后的完整 HTML 快照（含「我的作答」，即作答明细）
     * @type {string}
     * @memberof AdminReportDetailDto
     */
    html: string;
    /**
     * 结论副本（判定结果 + 当时命中的建议 entryCode）
     * @type {object}
     * @memberof AdminReportDetailDto
     */
    conclusion: object;
}
/**
 * 
 * @export
 * @interface AdminReportListDto
 */
export interface AdminReportListDto {
    /**
     * 
     * @type {Array<AdminReportSnapshotDto>}
     * @memberof AdminReportListDto
     */
    items: Array<AdminReportSnapshotDto>;
    /**
     * 符合筛选条件的总数
     * @type {number}
     * @memberof AdminReportListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface AdminReportSnapshotDto
 */
export interface AdminReportSnapshotDto {
    /**
     * 快照 ID
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    id: string;
    /**
     * 评测会话 ID
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    assessmentSessionId: string;
    /**
     * 用户 ID（内部标识）
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    userId: string;
    /**
     * 用户手机号（服务端脱敏；无手机号身份为 null）
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    userPhoneMasked: string | null;
    /**
     * 量表版本
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    scaleVersion: string;
    /**
     * 映射版本（量表版本 + 映射指纹）
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    mappingVersion: string;
    /**
     * 建议库版本
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    adviceVersion: string;
    /**
     * 模板版本
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    templateVersion: string;
    /**
     * AI 模型版本
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    aiModelVersion: string | null;
    /**
     * 提示词版本
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    promptVersion: string | null;
    /**
     * 生成时间（ISO8601）
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    generatedAt: string;
    /**
     * 落库时间（ISO8601）
     * @type {string}
     * @memberof AdminReportSnapshotDto
     */
    createdAt: string;
}
/**
 * 
 * @export
 * @interface AdminUserDto
 */
export interface AdminUserDto {
    /**
     * 用户内部 ID
     * @type {string}
     * @memberof AdminUserDto
     */
    userId: string;
    /**
     * 脱敏手机号（保留前 3 后 4，服务端脱敏，无 phone 身份为 null）
     * @type {string}
     * @memberof AdminUserDto
     */
    phoneMasked: string | null;
    /**
     * 身份提供方列表
     * @type {Array<string>}
     * @memberof AdminUserDto
     */
    providers: Array<string>;
    /**
     * 注册时间（ISO8601）
     * @type {string}
     * @memberof AdminUserDto
     */
    createdAt: string;
    /**
     * 是否已注销
     * @type {boolean}
     * @memberof AdminUserDto
     */
    deleted: boolean;
}
/**
 * 
 * @export
 * @interface AdminUserListDto
 */
export interface AdminUserListDto {
    /**
     * 
     * @type {Array<AdminUserDto>}
     * @memberof AdminUserListDto
     */
    items: Array<AdminUserDto>;
    /**
     * 命中总数（分页前）
     * @type {number}
     * @memberof AdminUserListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface AdviceEntryDto
 */
export interface AdviceEntryDto {
    /**
     * 条目内部 ID
     * @type {string}
     * @memberof AdviceEntryDto
     */
    id: string;
    /**
     * 可读稳定 code（AI 白名单校验用）
     * @type {string}
     * @memberof AdviceEntryDto
     */
    entryCode: string;
    /**
     * 分区
     * @type {string}
     * @memberof AdviceEntryDto
     */
    partition: AdviceEntryDtoPartitionEnum;
    /**
     * 短标题
     * @type {string}
     * @memberof AdviceEntryDto
     */
    title: string;
    /**
     * 建议正文（无品牌/链接/剂量）
     * @type {string}
     * @memberof AdviceEntryDto
     */
    body: string;
    /**
     * 
     * @type {Array<FoodDto>}
     * @memberof AdviceEntryDto
     */
    foods: Array<FoodDto>;
    /**
     * 适用体质（空数组 = 通用）
     * @type {Array<string>}
     * @memberof AdviceEntryDto
     */
    suitableDimensions: Array<string>;
    /**
     * 同分区排序
     * @type {number}
     * @memberof AdviceEntryDto
     */
    sortOrder: number;
}


/**
 * @export
 */
export const AdviceEntryDtoPartitionEnum = {
    Diet: 'diet',
    Routine: 'routine',
    Exercise: 'exercise',
    Emotion: 'emotion'
} as const;
export type AdviceEntryDtoPartitionEnum = typeof AdviceEntryDtoPartitionEnum[keyof typeof AdviceEntryDtoPartitionEnum];

/**
 * 
 * @export
 * @interface AdviceEntryUpdateResponseDto
 */
export interface AdviceEntryUpdateResponseDto {
    /**
     * 
     * @type {AdviceEntryDto}
     * @memberof AdviceEntryUpdateResponseDto
     */
    before: AdviceEntryDto | null;
    /**
     * 
     * @type {AdviceEntryDto}
     * @memberof AdviceEntryUpdateResponseDto
     */
    after: AdviceEntryDto;
}
/**
 * 
 * @export
 * @interface AdviceLibraryDto
 */
export interface AdviceLibraryDto {
    /**
     * 建议库版本
     * @type {string}
     * @memberof AdviceLibraryDto
     */
    version: string;
    /**
     * 
     * @type {Array<AdvicePartitionDto>}
     * @memberof AdviceLibraryDto
     */
    partitions: Array<AdvicePartitionDto>;
}
/**
 * 
 * @export
 * @interface AdvicePartitionDto
 */
export interface AdvicePartitionDto {
    /**
     * 分区
     * @type {string}
     * @memberof AdvicePartitionDto
     */
    partition: AdvicePartitionDtoPartitionEnum;
    /**
     * 分区中文名
     * @type {string}
     * @memberof AdvicePartitionDto
     */
    label: string;
    /**
     * 
     * @type {Array<AdviceEntryDto>}
     * @memberof AdvicePartitionDto
     */
    entries: Array<AdviceEntryDto>;
}


/**
 * @export
 */
export const AdvicePartitionDtoPartitionEnum = {
    Diet: 'diet',
    Routine: 'routine',
    Exercise: 'exercise',
    Emotion: 'emotion'
} as const;
export type AdvicePartitionDtoPartitionEnum = typeof AdvicePartitionDtoPartitionEnum[keyof typeof AdvicePartitionDtoPartitionEnum];

/**
 * 
 * @export
 * @interface AdviceVersionDetailDto
 */
export interface AdviceVersionDetailDto {
    /**
     * 版本号
     * @type {string}
     * @memberof AdviceVersionDetailDto
     */
    version: string;
    /**
     * 状态
     * @type {string}
     * @memberof AdviceVersionDetailDto
     */
    status: AdviceVersionDetailDtoStatusEnum;
    /**
     * 
     * @type {Array<AdviceEntryDto>}
     * @memberof AdviceVersionDetailDto
     */
    entries: Array<AdviceEntryDto>;
}


/**
 * @export
 */
export const AdviceVersionDetailDtoStatusEnum = {
    Draft: 'draft',
    Published: 'published'
} as const;
export type AdviceVersionDetailDtoStatusEnum = typeof AdviceVersionDetailDtoStatusEnum[keyof typeof AdviceVersionDetailDtoStatusEnum];

/**
 * 
 * @export
 * @interface AdviceVersionDto
 */
export interface AdviceVersionDto {
    /**
     * 版本号
     * @type {string}
     * @memberof AdviceVersionDto
     */
    version: string;
    /**
     * 状态
     * @type {string}
     * @memberof AdviceVersionDto
     */
    status: AdviceVersionDtoStatusEnum;
    /**
     * 备注
     * @type {string}
     * @memberof AdviceVersionDto
     */
    note: string | null;
    /**
     * 条目数
     * @type {number}
     * @memberof AdviceVersionDto
     */
    entryCount: number;
    /**
     * 发布时间（ISO8601）
     * @type {string}
     * @memberof AdviceVersionDto
     */
    publishedAt: string | null;
}


/**
 * @export
 */
export const AdviceVersionDtoStatusEnum = {
    Draft: 'draft',
    Published: 'published'
} as const;
export type AdviceVersionDtoStatusEnum = typeof AdviceVersionDtoStatusEnum[keyof typeof AdviceVersionDtoStatusEnum];

/**
 * 
 * @export
 * @interface AdviceVersionListDto
 */
export interface AdviceVersionListDto {
    /**
     * 
     * @type {Array<AdviceVersionDto>}
     * @memberof AdviceVersionListDto
     */
    items: Array<AdviceVersionDto>;
}
/**
 * 
 * @export
 * @interface AfterSaleDto
 */
export interface AfterSaleDto {
    /**
     * 
     * @type {string}
     * @memberof AfterSaleDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof AfterSaleDto
     */
    afterSaleNo: string;
    /**
     * 
     * @type {string}
     * @memberof AfterSaleDto
     */
    orderId: string;
    /**
     * 
     * @type {string}
     * @memberof AfterSaleDto
     */
    type: AfterSaleDtoTypeEnum;
    /**
     * 
     * @type {string}
     * @memberof AfterSaleDto
     */
    status: AfterSaleDtoStatusEnum;
    /**
     * 
     * @type {string}
     * @memberof AfterSaleDto
     */
    reason: string;
    /**
     * 
     * @type {object}
     * @memberof AfterSaleDto
     */
    description?: object;
    /**
     * 申请退款金额（分），服务端计算（S1）
     * @type {number}
     * @memberof AfterSaleDto
     */
    amountCents: number;
    /**
     * 
     * @type {Array<AfterSaleItemDto>}
     * @memberof AfterSaleDto
     */
    items: Array<AfterSaleItemDto>;
    /**
     * 申请时的订单状态（拒绝/部分退后回退到该状态）
     * @type {string}
     * @memberof AfterSaleDto
     */
    fromStatus: string;
    /**
     * 
     * @type {object}
     * @memberof AfterSaleDto
     */
    rejectReason?: object;
    /**
     * 
     * @type {object}
     * @memberof AfterSaleDto
     */
    failReason?: object;
    /**
     * 
     * @type {string}
     * @memberof AfterSaleDto
     */
    appliedAt: string;
    /**
     * 
     * @type {object}
     * @memberof AfterSaleDto
     */
    reviewedAt?: object;
    /**
     * 
     * @type {object}
     * @memberof AfterSaleDto
     */
    refundedAt?: object;
}


/**
 * @export
 */
export const AfterSaleDtoTypeEnum = {
    RefundOnly: 'refund_only',
    ReturnRefund: 'return_refund'
} as const;
export type AfterSaleDtoTypeEnum = typeof AfterSaleDtoTypeEnum[keyof typeof AfterSaleDtoTypeEnum];

/**
 * @export
 */
export const AfterSaleDtoStatusEnum = {
    Applied: 'applied',
    Approved: 'approved',
    Refunding: 'refunding',
    Refunded: 'refunded',
    Rejected: 'rejected'
} as const;
export type AfterSaleDtoStatusEnum = typeof AfterSaleDtoStatusEnum[keyof typeof AfterSaleDtoStatusEnum];

/**
 * 
 * @export
 * @interface AfterSaleItemDto
 */
export interface AfterSaleItemDto {
    /**
     * 
     * @type {string}
     * @memberof AfterSaleItemDto
     */
    orderItemId: string;
    /**
     * 
     * @type {string}
     * @memberof AfterSaleItemDto
     */
    skuId: string;
    /**
     * 下单时的商品标题快照
     * @type {string}
     * @memberof AfterSaleItemDto
     */
    productTitle: string;
    /**
     * 下单时的规格快照
     * @type {string}
     * @memberof AfterSaleItemDto
     */
    spec: string;
    /**
     * 下单时的单价快照（分）
     * @type {number}
     * @memberof AfterSaleItemDto
     */
    unitPriceCents: number;
    /**
     * 
     * @type {number}
     * @memberof AfterSaleItemDto
     */
    quantity: number;
    /**
     * 
     * @type {number}
     * @memberof AfterSaleItemDto
     */
    amountCents: number;
}
/**
 * 
 * @export
 * @interface AfterSaleListDto
 */
export interface AfterSaleListDto {
    /**
     * 
     * @type {Array<AfterSaleDto>}
     * @memberof AfterSaleListDto
     */
    items: Array<AfterSaleDto>;
    /**
     * 
     * @type {number}
     * @memberof AfterSaleListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface AgreementDto
 */
export interface AgreementDto {
    /**
     * 协议类型
     * @type {string}
     * @memberof AgreementDto
     */
    code: AgreementDtoCodeEnum;
    /**
     * 版本号
     * @type {string}
     * @memberof AgreementDto
     */
    version: string;
    /**
     * 协议标题
     * @type {string}
     * @memberof AgreementDto
     */
    title: string;
    /**
     * 是否必须单独同意（不得与其他协议打包）
     * @type {boolean}
     * @memberof AgreementDto
     */
    requiresSeparateConsent: boolean;
    /**
     * 生效时间（ISO8601）
     * @type {string}
     * @memberof AgreementDto
     */
    effectiveAt: string;
}


/**
 * @export
 */
export const AgreementDtoCodeEnum = {
    PrivacyPolicy: 'privacy_policy',
    UserAgreement: 'user_agreement',
    HealthData: 'health_data'
} as const;
export type AgreementDtoCodeEnum = typeof AgreementDtoCodeEnum[keyof typeof AgreementDtoCodeEnum];

/**
 * 
 * @export
 * @interface AgreementsResponseDto
 */
export interface AgreementsResponseDto {
    /**
     * 
     * @type {Array<AgreementDto>}
     * @memberof AgreementsResponseDto
     */
    items: Array<AgreementDto>;
}
/**
 * 
 * @export
 * @interface AiCachePurgeDto
 */
export interface AiCachePurgeDto {
    /**
     * 删除的缓存条数
     * @type {number}
     * @memberof AiCachePurgeDto
     */
    deleted: number;
}
/**
 * 
 * @export
 * @interface AiHealthDto
 */
export interface AiHealthDto {
    /**
     * 模型提供方
     * @type {string}
     * @memberof AiHealthDto
     */
    provider: string;
    /**
     * 模型名
     * @type {string}
     * @memberof AiHealthDto
     */
    model: string;
    /**
     * 模型版本
     * @type {string}
     * @memberof AiHealthDto
     */
    modelVersion: string;
    /**
     * 当前已发布提示词版本
     * @type {string}
     * @memberof AiHealthDto
     */
    promptVersion: string | null;
    /**
     * 统计窗口（天）
     * @type {number}
     * @memberof AiHealthDto
     */
    windowDays: number;
    /**
     * 窗口内调用数
     * @type {number}
     * @memberof AiHealthDto
     */
    invocations: number;
    /**
     * 通过校验率（含缓存命中）
     * @type {number}
     * @memberof AiHealthDto
     */
    successRate: number;
    /**
     * 缓存命中率
     * @type {number}
     * @memberof AiHealthDto
     */
    cacheHitRate: number;
    /**
     * 降级率（rejected + timeout + error）
     * @type {number}
     * @memberof AiHealthDto
     */
    fallbackRate: number;
}
/**
 * 
 * @export
 * @interface AiInvocationDto
 */
export interface AiInvocationDto {
    /**
     * 
     * @type {string}
     * @memberof AiInvocationDto
     */
    id: string;
    /**
     * 调用结果
     * @type {string}
     * @memberof AiInvocationDto
     */
    status: AiInvocationDtoStatusEnum;
    /**
     * 模型提供方
     * @type {string}
     * @memberof AiInvocationDto
     */
    provider: string;
    /**
     * 模型名
     * @type {string}
     * @memberof AiInvocationDto
     */
    model: string;
    /**
     * 模型版本（落快照 aiModelVersion）
     * @type {string}
     * @memberof AiInvocationDto
     */
    modelVersion: string;
    /**
     * 提示词版本（落快照 promptVersion）
     * @type {string}
     * @memberof AiInvocationDto
     */
    promptVersion: string;
    /**
     * 是否缓存命中
     * @type {boolean}
     * @memberof AiInvocationDto
     */
    cacheHit: boolean;
    /**
     * 拒绝/失败原因码
     * @type {string}
     * @memberof AiInvocationDto
     */
    reasonCode: string | null;
    /**
     * 耗时（毫秒）
     * @type {number}
     * @memberof AiInvocationDto
     */
    latencyMs: number;
    /**
     * 请求摘要（维度码/年龄段/entryCode，不含作答明细）
     * @type {object}
     * @memberof AiInvocationDto
     */
    requestSummary: object;
    /**
     * 响应原文（截断 16KB）
     * @type {string}
     * @memberof AiInvocationDto
     */
    responseRaw: string | null;
    /**
     * 校验错误明细
     * @type {object}
     * @memberof AiInvocationDto
     */
    validationErrors: object | null;
    /**
     * 调用时间（ISO8601）
     * @type {string}
     * @memberof AiInvocationDto
     */
    createdAt: string;
}


/**
 * @export
 */
export const AiInvocationDtoStatusEnum = {
    Success: 'success',
    Rejected: 'rejected',
    Timeout: 'timeout',
    Error: 'error'
} as const;
export type AiInvocationDtoStatusEnum = typeof AiInvocationDtoStatusEnum[keyof typeof AiInvocationDtoStatusEnum];

/**
 * 
 * @export
 * @interface AiInvocationListDto
 */
export interface AiInvocationListDto {
    /**
     * 
     * @type {Array<AiInvocationDto>}
     * @memberof AiInvocationListDto
     */
    items: Array<AiInvocationDto>;
    /**
     * 总条数
     * @type {number}
     * @memberof AiInvocationListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface AiPromptDto
 */
export interface AiPromptDto {
    /**
     * 提示词版本
     * @type {string}
     * @memberof AiPromptDto
     */
    version: string;
    /**
     * 状态
     * @type {string}
     * @memberof AiPromptDto
     */
    status: AiPromptDtoStatusEnum;
    /**
     * 系统约束（角色 + 禁止事项）
     * @type {string}
     * @memberof AiPromptDto
     */
    systemPrompt: string;
    /**
     * 用户消息模板（占位符 {{conclusion}}/{{advice}}/{{ageBand}}）
     * @type {string}
     * @memberof AiPromptDto
     */
    userTemplate: string;
    /**
     * 输出契约版本
     * @type {string}
     * @memberof AiPromptDto
     */
    outputSchema: string;
    /**
     * 提示词指纹（发布时计算）
     * @type {string}
     * @memberof AiPromptDto
     */
    checksum: string;
    /**
     * 备注
     * @type {string}
     * @memberof AiPromptDto
     */
    note: string | null;
    /**
     * 发布时间（ISO8601）
     * @type {string}
     * @memberof AiPromptDto
     */
    publishedAt: string | null;
    /**
     * 创建时间（ISO8601）
     * @type {string}
     * @memberof AiPromptDto
     */
    createdAt: string;
}


/**
 * @export
 */
export const AiPromptDtoStatusEnum = {
    Draft: 'draft',
    Published: 'published'
} as const;
export type AiPromptDtoStatusEnum = typeof AiPromptDtoStatusEnum[keyof typeof AiPromptDtoStatusEnum];

/**
 * 
 * @export
 * @interface AiPromptListDto
 */
export interface AiPromptListDto {
    /**
     * 
     * @type {Array<AiPromptDto>}
     * @memberof AiPromptListDto
     */
    items: Array<AiPromptDto>;
}
/**
 * 
 * @export
 * @interface AssessmentResultDto
 */
export interface AssessmentResultDto {
    /**
     * 会话 ID
     * @type {string}
     * @memberof AssessmentResultDto
     */
    sessionId: string;
    /**
     * 会话状态
     * @type {string}
     * @memberof AssessmentResultDto
     */
    status: AssessmentResultDtoStatusEnum;
    /**
     * 提交时间（ISO8601）
     * @type {string}
     * @memberof AssessmentResultDto
     */
    submittedAt: string | null;
    /**
     * 结构化判定结果（各维度分、阈值档位、主体质、兼夹；与 T2.2 纯函数输出一致）
     * @type {{ [key: string]: any; }}
     * @memberof AssessmentResultDto
     */
    result: { [key: string]: any; };
    /**
     * 结论文案
     * @type {string}
     * @memberof AssessmentResultDto
     */
    conclusion: string;
}


/**
 * @export
 */
export const AssessmentResultDtoStatusEnum = {
    InProgress: 'in_progress',
    Submitted: 'submitted'
} as const;
export type AssessmentResultDtoStatusEnum = typeof AssessmentResultDtoStatusEnum[keyof typeof AssessmentResultDtoStatusEnum];

/**
 * 
 * @export
 * @interface AssessmentSessionDto
 */
export interface AssessmentSessionDto {
    /**
     * 会话 ID
     * @type {string}
     * @memberof AssessmentSessionDto
     */
    id: string;
    /**
     * 会话状态
     * @type {string}
     * @memberof AssessmentSessionDto
     */
    status: AssessmentSessionDtoStatusEnum;
    /**
     * 锁定的量表版本
     * @type {string}
     * @memberof AssessmentSessionDto
     */
    version: string;
    /**
     * 题目总数
     * @type {number}
     * @memberof AssessmentSessionDto
     */
    questionCount: number;
    /**
     * 已答题数
     * @type {number}
     * @memberof AssessmentSessionDto
     */
    answeredCount: number;
    /**
     * 已答题序（升序）
     * @type {Array<number>}
     * @memberof AssessmentSessionDto
     */
    answeredSeqs: Array<number>;
    /**
     * 作答快照：题序 → 分值（1-5）
     * @type {{ [key: string]: number; }}
     * @memberof AssessmentSessionDto
     */
    answers: { [key: string]: number; };
    /**
     * 创建时间（ISO8601）
     * @type {string}
     * @memberof AssessmentSessionDto
     */
    createdAt: string;
    /**
     * 最后更新时间（ISO8601）
     * @type {string}
     * @memberof AssessmentSessionDto
     */
    updatedAt: string;
    /**
     * 提交时间（ISO8601，未提交为 null）
     * @type {string}
     * @memberof AssessmentSessionDto
     */
    submittedAt: string | null;
}


/**
 * @export
 */
export const AssessmentSessionDtoStatusEnum = {
    InProgress: 'in_progress',
    Submitted: 'submitted'
} as const;
export type AssessmentSessionDtoStatusEnum = typeof AssessmentSessionDtoStatusEnum[keyof typeof AssessmentSessionDtoStatusEnum];

/**
 * 
 * @export
 * @interface AuditLogDto
 */
export interface AuditLogDto {
    /**
     * 日志 ID
     * @type {string}
     * @memberof AuditLogDto
     */
    id: string;
    /**
     * 操作人 user_id（系统操作可为 null）
     * @type {string}
     * @memberof AuditLogDto
     */
    actorId: string | null;
    /**
     * 操作人角色（未分配角色为 null）
     * @type {string}
     * @memberof AuditLogDto
     */
    actorRole: string | null;
    /**
     * 动作（resource.action 或 admin.access）
     * @type {string}
     * @memberof AuditLogDto
     */
    action: string;
    /**
     * 资源域
     * @type {string}
     * @memberof AuditLogDto
     */
    resource: string;
    /**
     * 资源 ID（如被指派用户 ID）
     * @type {string}
     * @memberof AuditLogDto
     */
    resourceId: string | null;
    /**
     * 结果
     * @type {string}
     * @memberof AuditLogDto
     */
    result: AuditLogDtoResultEnum;
    /**
     * HTTP 方法
     * @type {string}
     * @memberof AuditLogDto
     */
    method: string;
    /**
     * 请求路径
     * @type {string}
     * @memberof AuditLogDto
     */
    path: string;
    /**
     * 来源 IP
     * @type {string}
     * @memberof AuditLogDto
     */
    ip: string | null;
    /**
     * User-Agent
     * @type {string}
     * @memberof AuditLogDto
     */
    userAgent: string | null;
    /**
     * 变更前值（JSON，可为 null）
     * @type {{ [key: string]: any; }}
     * @memberof AuditLogDto
     */
    before: { [key: string]: any; } | null;
    /**
     * 变更后值（JSON，可为 null）
     * @type {{ [key: string]: any; }}
     * @memberof AuditLogDto
     */
    after: { [key: string]: any; } | null;
    /**
     * 时间（ISO8601）
     * @type {string}
     * @memberof AuditLogDto
     */
    createdAt: string;
}


/**
 * @export
 */
export const AuditLogDtoResultEnum = {
    Success: 'success',
    Denied: 'denied'
} as const;
export type AuditLogDtoResultEnum = typeof AuditLogDtoResultEnum[keyof typeof AuditLogDtoResultEnum];

/**
 * 
 * @export
 * @interface AuditLogListDto
 */
export interface AuditLogListDto {
    /**
     * 
     * @type {Array<AuditLogDto>}
     * @memberof AuditLogListDto
     */
    items: Array<AuditLogDto>;
    /**
     * 命中总数（分页前）
     * @type {number}
     * @memberof AuditLogListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface CancelDeletionResponseDto
 */
export interface CancelDeletionResponseDto {
    /**
     * 是否撤回成功
     * @type {boolean}
     * @memberof CancelDeletionResponseDto
     */
    ok: boolean;
    /**
     * 原冷却期截止时间（ISO8601）
     * @type {string}
     * @memberof CancelDeletionResponseDto
     */
    coolingOffUntil: string;
}
/**
 * 
 * @export
 * @interface CapabilitiesResponseDto
 */
export interface CapabilitiesResponseDto {
    /**
     * x-client 端类型
     * @type {string}
     * @memberof CapabilitiesResponseDto
     */
    client: CapabilitiesResponseDtoClientEnum;
    /**
     * 
     * @type {CapabilityFlagsDto}
     * @memberof CapabilitiesResponseDto
     */
    capabilities: CapabilityFlagsDto;
}


/**
 * @export
 */
export const CapabilitiesResponseDtoClientEnum = {
    Android: 'android',
    Wxmini: 'wxmini',
    Web: 'web'
} as const;
export type CapabilitiesResponseDtoClientEnum = typeof CapabilitiesResponseDtoClientEnum[keyof typeof CapabilitiesResponseDtoClientEnum];

/**
 * 
 * @export
 * @interface CapabilityFlagsDto
 */
export interface CapabilityFlagsDto {
    /**
     * 体质评测
     * @type {boolean}
     * @memberof CapabilityFlagsDto
     */
    assessment: boolean;
    /**
     * AI 解读文案
     * @type {boolean}
     * @memberof CapabilityFlagsDto
     */
    aiReport: boolean;
    /**
     * 内容频道
     * @type {boolean}
     * @memberof CapabilityFlagsDto
     */
    content: boolean;
    /**
     * 商城
     * @type {boolean}
     * @memberof CapabilityFlagsDto
     */
    shop: boolean;
}
/**
 * 
 * @export
 * @interface CartDto
 */
export interface CartDto {
    /**
     * 
     * @type {Array<CartItemDto>}
     * @memberof CartDto
     */
    items: Array<CartItemDto>;
    /**
     * 
     * @type {CartSummaryDto}
     * @memberof CartDto
     */
    summary: CartSummaryDto;
}
/**
 * 
 * @export
 * @interface CartItemDto
 */
export interface CartItemDto {
    /**
     * 
     * @type {string}
     * @memberof CartItemDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof CartItemDto
     */
    skuId: string;
    /**
     * 
     * @type {string}
     * @memberof CartItemDto
     */
    productId: string;
    /**
     * 
     * @type {string}
     * @memberof CartItemDto
     */
    productTitle: string;
    /**
     * 规格组合
     * @type {string}
     * @memberof CartItemDto
     */
    spec: string;
    /**
     * 单价（分）：一律服务端价，客户端价格不参与计算（S1）
     * @type {number}
     * @memberof CartItemDto
     */
    priceCents: number;
    /**
     * 
     * @type {number}
     * @memberof CartItemDto
     */
    quantity: number;
    /**
     * 当前库存
     * @type {number}
     * @memberof CartItemDto
     */
    stock: number;
    /**
     * 是否可结算（下架/停用/无货/库存不足为 false）
     * @type {boolean}
     * @memberof CartItemDto
     */
    valid: boolean;
    /**
     * 失效原因，valid=true 时为 null
     * @type {string}
     * @memberof CartItemDto
     */
    invalidReason?: CartItemDtoInvalidReasonEnum;
}


/**
 * @export
 */
export const CartItemDtoInvalidReasonEnum = {
    ProductNotOnSale: 'product_not_on_sale',
    SkuDisabled: 'sku_disabled',
    OutOfStock: 'out_of_stock',
    InsufficientStock: 'insufficient_stock'
} as const;
export type CartItemDtoInvalidReasonEnum = typeof CartItemDtoInvalidReasonEnum[keyof typeof CartItemDtoInvalidReasonEnum];

/**
 * 
 * @export
 * @interface CartSummaryDto
 */
export interface CartSummaryDto {
    /**
     * 条目数（含失效）
     * @type {number}
     * @memberof CartSummaryDto
     */
    itemCount: number;
    /**
     * 有效项数量合计
     * @type {number}
     * @memberof CartSummaryDto
     */
    totalQuantity: number;
    /**
     * 有效项金额合计（分），服务端计算（S1）
     * @type {number}
     * @memberof CartSummaryDto
     */
    totalAmountCents: number;
    /**
     * 失效条目数
     * @type {number}
     * @memberof CartSummaryDto
     */
    invalidCount: number;
}
/**
 * 
 * @export
 * @interface ComplianceCheckRequestDto
 */
export interface ComplianceCheckRequestDto {
    /**
     * 合规场景
     * @type {string}
     * @memberof ComplianceCheckRequestDto
     */
    scene: ComplianceCheckRequestDtoSceneEnum;
    /**
     * 待校验文案（1–20000 字，原文不落库）
     * @type {string}
     * @memberof ComplianceCheckRequestDto
     */
    text: string;
    /**
     * 来源字段名，如 title / detail / reply
     * @type {string}
     * @memberof ComplianceCheckRequestDto
     */
    field?: string;
    /**
     * 业务对象类型，如 product / review / content
     * @type {string}
     * @memberof ComplianceCheckRequestDto
     */
    subjectType?: string;
    /**
     * 业务对象 ID（复核时按它回业务表取原文）
     * @type {string}
     * @memberof ComplianceCheckRequestDto
     */
    subjectId?: string;
}


/**
 * @export
 */
export const ComplianceCheckRequestDtoSceneEnum = {
    ProductTitle: 'product_title',
    ProductSellingPoint: 'product_selling_point',
    ProductDetail: 'product_detail',
    ProductTag: 'product_tag',
    ReviewReply: 'review_reply',
    CsReply: 'cs_reply',
    Content: 'content',
    Advice: 'advice',
    Report: 'report',
    AiOutput: 'ai_output'
} as const;
export type ComplianceCheckRequestDtoSceneEnum = typeof ComplianceCheckRequestDtoSceneEnum[keyof typeof ComplianceCheckRequestDtoSceneEnum];

/**
 * 
 * @export
 * @interface ComplianceCheckResultDto
 */
export interface ComplianceCheckResultDto {
    /**
     * 放行或拦截
     * @type {string}
     * @memberof ComplianceCheckResultDto
     */
    verdict: ComplianceCheckResultDtoVerdictEnum;
    /**
     * 场景
     * @type {string}
     * @memberof ComplianceCheckResultDto
     */
    scene: ComplianceCheckResultDtoSceneEnum;
    /**
     * 来源字段名
     * @type {string}
     * @memberof ComplianceCheckResultDto
     */
    field: string;
    /**
     * 规则集版本（词库变更必须递增）
     * @type {string}
     * @memberof ComplianceCheckResultDto
     */
    ruleSetVersion: string;
    /**
     * 规则集指纹（规则目录 + 全部词表）
     * @type {string}
     * @memberof ComplianceCheckResultDto
     */
    ruleSetFingerprint: string;
    /**
     * 原文 sha256 前 32 hex（不存原文）
     * @type {string}
     * @memberof ComplianceCheckResultDto
     */
    textDigest: string;
    /**
     * 原文长度（字符数）
     * @type {number}
     * @memberof ComplianceCheckResultDto
     */
    textLength: number;
    /**
     * 
     * @type {Array<ComplianceHitDto>}
     * @memberof ComplianceCheckResultDto
     */
    hits: Array<ComplianceHitDto>;
}


/**
 * @export
 */
export const ComplianceCheckResultDtoVerdictEnum = {
    Pass: 'pass',
    Block: 'block'
} as const;
export type ComplianceCheckResultDtoVerdictEnum = typeof ComplianceCheckResultDtoVerdictEnum[keyof typeof ComplianceCheckResultDtoVerdictEnum];

/**
 * @export
 */
export const ComplianceCheckResultDtoSceneEnum = {
    ProductTitle: 'product_title',
    ProductSellingPoint: 'product_selling_point',
    ProductDetail: 'product_detail',
    ProductTag: 'product_tag',
    ReviewReply: 'review_reply',
    CsReply: 'cs_reply',
    Content: 'content',
    Advice: 'advice',
    Report: 'report',
    AiOutput: 'ai_output'
} as const;
export type ComplianceCheckResultDtoSceneEnum = typeof ComplianceCheckResultDtoSceneEnum[keyof typeof ComplianceCheckResultDtoSceneEnum];

/**
 * 
 * @export
 * @interface ComplianceHitDto
 */
export interface ComplianceHitDto {
    /**
     * 规则 ID
     * @type {string}
     * @memberof ComplianceHitDto
     */
    ruleId: ComplianceHitDtoRuleIdEnum;
    /**
     * 规则中文名
     * @type {string}
     * @memberof ComplianceHitDto
     */
    ruleName: string;
    /**
     * 严重级别：block 命中即拦截
     * @type {string}
     * @memberof ComplianceHitDto
     */
    severity: string;
    /**
     * 命中的词或正则片段
     * @type {string}
     * @memberof ComplianceHitDto
     */
    term: string;
    /**
     * 在原文中的起始位置
     * @type {number}
     * @memberof ComplianceHitDto
     */
    index: number;
    /**
     * 命中说明（规则 ID + 规则名 + 命中词）
     * @type {string}
     * @memberof ComplianceHitDto
     */
    message: string;
}


/**
 * @export
 */
export const ComplianceHitDtoRuleIdEnum = {
    C1: 'C1',
    C2: 'C2',
    C3: 'C3',
    C4: 'C4',
    C5: 'C5',
    C6: 'C6',
    C7: 'C7',
    C8: 'C8',
    C9: 'C9'
} as const;
export type ComplianceHitDtoRuleIdEnum = typeof ComplianceHitDtoRuleIdEnum[keyof typeof ComplianceHitDtoRuleIdEnum];

/**
 * 
 * @export
 * @interface ComplianceHitLogDto
 */
export interface ComplianceHitLogDto {
    /**
     * 命中记录 ID
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    id: string;
    /**
     * 场景
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    scene: ComplianceHitLogDtoSceneEnum;
    /**
     * 规则 ID
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    ruleId: ComplianceHitLogDtoRuleIdEnum;
    /**
     * 规则中文名
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    ruleName: string;
    /**
     * 严重级别
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    severity: string;
    /**
     * 命中的词
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    term: string;
    /**
     * 来源字段名
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    field: string;
    /**
     * 原文指纹（不存原文）
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    textDigest: string;
    /**
     * 原文长度
     * @type {number}
     * @memberof ComplianceHitLogDto
     */
    textLength: number;
    /**
     * 业务对象类型
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    subjectType: string | null;
    /**
     * 业务对象 ID
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    subjectId: string | null;
    /**
     * 操作人 user_id
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    actorId: string | null;
    /**
     * 端类型
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    clientType: string | null;
    /**
     * 规则集版本
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    ruleSetVersion: string;
    /**
     * 发生时间（ISO 8601）
     * @type {string}
     * @memberof ComplianceHitLogDto
     */
    createdAt: string;
}


/**
 * @export
 */
export const ComplianceHitLogDtoSceneEnum = {
    ProductTitle: 'product_title',
    ProductSellingPoint: 'product_selling_point',
    ProductDetail: 'product_detail',
    ProductTag: 'product_tag',
    ReviewReply: 'review_reply',
    CsReply: 'cs_reply',
    Content: 'content',
    Advice: 'advice',
    Report: 'report',
    AiOutput: 'ai_output'
} as const;
export type ComplianceHitLogDtoSceneEnum = typeof ComplianceHitLogDtoSceneEnum[keyof typeof ComplianceHitLogDtoSceneEnum];

/**
 * @export
 */
export const ComplianceHitLogDtoRuleIdEnum = {
    C1: 'C1',
    C2: 'C2',
    C3: 'C3',
    C4: 'C4',
    C5: 'C5',
    C6: 'C6',
    C7: 'C7',
    C8: 'C8',
    C9: 'C9'
} as const;
export type ComplianceHitLogDtoRuleIdEnum = typeof ComplianceHitLogDtoRuleIdEnum[keyof typeof ComplianceHitLogDtoRuleIdEnum];

/**
 * 
 * @export
 * @interface ComplianceHitLogListDto
 */
export interface ComplianceHitLogListDto {
    /**
     * 
     * @type {Array<ComplianceHitLogDto>}
     * @memberof ComplianceHitLogListDto
     */
    items: Array<ComplianceHitLogDto>;
    /**
     * 符合筛选条件的总数
     * @type {number}
     * @memberof ComplianceHitLogListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface ComplianceRuleDto
 */
export interface ComplianceRuleDto {
    /**
     * 规则 ID
     * @type {string}
     * @memberof ComplianceRuleDto
     */
    id: ComplianceRuleDtoIdEnum;
    /**
     * 规则中文名
     * @type {string}
     * @memberof ComplianceRuleDto
     */
    name: string;
    /**
     * 规则说明（含需求依据）
     * @type {string}
     * @memberof ComplianceRuleDto
     */
    description: string;
    /**
     * 严重级别
     * @type {string}
     * @memberof ComplianceRuleDto
     */
    severity: string;
    /**
     * 适用场景
     * @type {Array<string>}
     * @memberof ComplianceRuleDto
     */
    scenes: Array<ComplianceRuleDtoScenesEnum>;
}


/**
 * @export
 */
export const ComplianceRuleDtoIdEnum = {
    C1: 'C1',
    C2: 'C2',
    C3: 'C3',
    C4: 'C4',
    C5: 'C5',
    C6: 'C6',
    C7: 'C7',
    C8: 'C8',
    C9: 'C9'
} as const;
export type ComplianceRuleDtoIdEnum = typeof ComplianceRuleDtoIdEnum[keyof typeof ComplianceRuleDtoIdEnum];

/**
 * @export
 */
export const ComplianceRuleDtoScenesEnum = {
    ProductTitle: 'product_title',
    ProductSellingPoint: 'product_selling_point',
    ProductDetail: 'product_detail',
    ProductTag: 'product_tag',
    ReviewReply: 'review_reply',
    CsReply: 'cs_reply',
    Content: 'content',
    Advice: 'advice',
    Report: 'report',
    AiOutput: 'ai_output'
} as const;
export type ComplianceRuleDtoScenesEnum = typeof ComplianceRuleDtoScenesEnum[keyof typeof ComplianceRuleDtoScenesEnum];

/**
 * 
 * @export
 * @interface ComplianceRuleListDto
 */
export interface ComplianceRuleListDto {
    /**
     * 规则集版本
     * @type {string}
     * @memberof ComplianceRuleListDto
     */
    ruleSetVersion: string;
    /**
     * 规则集指纹
     * @type {string}
     * @memberof ComplianceRuleListDto
     */
    ruleSetFingerprint: string;
    /**
     * 
     * @type {Array<ComplianceSceneDto>}
     * @memberof ComplianceRuleListDto
     */
    scenes: Array<ComplianceSceneDto>;
    /**
     * 
     * @type {Array<ComplianceRuleDto>}
     * @memberof ComplianceRuleListDto
     */
    rules: Array<ComplianceRuleDto>;
}
/**
 * 
 * @export
 * @interface ComplianceSceneDto
 */
export interface ComplianceSceneDto {
    /**
     * 场景 code
     * @type {string}
     * @memberof ComplianceSceneDto
     */
    scene: ComplianceSceneDtoSceneEnum;
    /**
     * 场景中文名
     * @type {string}
     * @memberof ComplianceSceneDto
     */
    label: string;
}


/**
 * @export
 */
export const ComplianceSceneDtoSceneEnum = {
    ProductTitle: 'product_title',
    ProductSellingPoint: 'product_selling_point',
    ProductDetail: 'product_detail',
    ProductTag: 'product_tag',
    ReviewReply: 'review_reply',
    CsReply: 'cs_reply',
    Content: 'content',
    Advice: 'advice',
    Report: 'report',
    AiOutput: 'ai_output'
} as const;
export type ComplianceSceneDtoSceneEnum = typeof ComplianceSceneDtoSceneEnum[keyof typeof ComplianceSceneDtoSceneEnum];

/**
 * 
 * @export
 * @interface ComplianceStatItemDto
 */
export interface ComplianceStatItemDto {
    /**
     * 规则 ID 或场景 code
     * @type {string}
     * @memberof ComplianceStatItemDto
     */
    key: string;
    /**
     * 命中行数
     * @type {number}
     * @memberof ComplianceStatItemDto
     */
    count: number;
}
/**
 * 
 * @export
 * @interface ComplianceStatsDto
 */
export interface ComplianceStatsDto {
    /**
     * 统计窗口（天）
     * @type {number}
     * @memberof ComplianceStatsDto
     */
    windowDays: number;
    /**
     * 窗口内命中行数合计
     * @type {number}
     * @memberof ComplianceStatsDto
     */
    totalHits: number;
    /**
     * 
     * @type {Array<ComplianceStatItemDto>}
     * @memberof ComplianceStatsDto
     */
    byRule: Array<ComplianceStatItemDto>;
    /**
     * 
     * @type {Array<ComplianceStatItemDto>}
     * @memberof ComplianceStatsDto
     */
    byScene: Array<ComplianceStatItemDto>;
}
/**
 * 
 * @export
 * @interface ConsentStatusItemDto
 */
export interface ConsentStatusItemDto {
    /**
     * 协议类型
     * @type {string}
     * @memberof ConsentStatusItemDto
     */
    code: ConsentStatusItemDtoCodeEnum;
    /**
     * 版本号
     * @type {string}
     * @memberof ConsentStatusItemDto
     */
    version: string;
    /**
     * 协议标题
     * @type {string}
     * @memberof ConsentStatusItemDto
     */
    title: string;
    /**
     * 是否必须单独同意（不得与其他协议打包）
     * @type {boolean}
     * @memberof ConsentStatusItemDto
     */
    requiresSeparateConsent: boolean;
    /**
     * 生效时间（ISO8601）
     * @type {string}
     * @memberof ConsentStatusItemDto
     */
    effectiveAt: string;
    /**
     * 同意状态
     * @type {string}
     * @memberof ConsentStatusItemDto
     */
    status: ConsentStatusItemDtoStatusEnum;
    /**
     * 当前生效的同意版本（未同意为 null）
     * @type {string}
     * @memberof ConsentStatusItemDto
     */
    consentedVersion: string | null;
    /**
     * 同意时间（ISO8601，未同意为 null）
     * @type {string}
     * @memberof ConsentStatusItemDto
     */
    consentedAt: string | null;
}


/**
 * @export
 */
export const ConsentStatusItemDtoCodeEnum = {
    PrivacyPolicy: 'privacy_policy',
    UserAgreement: 'user_agreement',
    HealthData: 'health_data'
} as const;
export type ConsentStatusItemDtoCodeEnum = typeof ConsentStatusItemDtoCodeEnum[keyof typeof ConsentStatusItemDtoCodeEnum];

/**
 * @export
 */
export const ConsentStatusItemDtoStatusEnum = {
    Granted: 'granted',
    Outdated: 'outdated',
    Revoked: 'revoked',
    Missing: 'missing'
} as const;
export type ConsentStatusItemDtoStatusEnum = typeof ConsentStatusItemDtoStatusEnum[keyof typeof ConsentStatusItemDtoStatusEnum];

/**
 * 
 * @export
 * @interface ConsentStatusResponseDto
 */
export interface ConsentStatusResponseDto {
    /**
     * 
     * @type {Array<ConsentStatusItemDto>}
     * @memberof ConsentStatusResponseDto
     */
    items: Array<ConsentStatusItemDto>;
}
/**
 * 
 * @export
 * @interface ContentDto
 */
export interface ContentDto {
    /**
     * 
     * @type {string}
     * @memberof ContentDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof ContentDto
     */
    contentNo: string;
    /**
     * 
     * @type {string}
     * @memberof ContentDto
     */
    category: ContentDtoCategoryEnum;
    /**
     * 
     * @type {string}
     * @memberof ContentDto
     */
    title: string;
    /**
     * 
     * @type {string}
     * @memberof ContentDto
     */
    summary: string;
    /**
     * 
     * @type {string}
     * @memberof ContentDto
     */
    body: string;
    /**
     * 
     * @type {object}
     * @memberof ContentDto
     */
    coverKey?: object;
    /**
     * 
     * @type {string}
     * @memberof ContentDto
     */
    status: ContentDtoStatusEnum;
    /**
     * 
     * @type {number}
     * @memberof ContentDto
     */
    version: number;
    /**
     * 
     * @type {object}
     * @memberof ContentDto
     */
    rejectReason?: object;
    /**
     * 
     * @type {object}
     * @memberof ContentDto
     */
    publishedAt?: object;
    /**
     * 
     * @type {string}
     * @memberof ContentDto
     */
    createdAt: string;
}


/**
 * @export
 */
export const ContentDtoCategoryEnum = {
    Constitution: 'constitution',
    Ingredient: 'ingredient',
    Season: 'season',
    Lifestyle: 'lifestyle'
} as const;
export type ContentDtoCategoryEnum = typeof ContentDtoCategoryEnum[keyof typeof ContentDtoCategoryEnum];

/**
 * @export
 */
export const ContentDtoStatusEnum = {
    Draft: 'draft',
    Review: 'review',
    Published: 'published',
    Rejected: 'rejected'
} as const;
export type ContentDtoStatusEnum = typeof ContentDtoStatusEnum[keyof typeof ContentDtoStatusEnum];

/**
 * 
 * @export
 * @interface ContentListDto
 */
export interface ContentListDto {
    /**
     * 
     * @type {Array<ContentDto>}
     * @memberof ContentListDto
     */
    items: Array<ContentDto>;
    /**
     * 
     * @type {number}
     * @memberof ContentListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface ContentVersionDto
 */
export interface ContentVersionDto {
    /**
     * 
     * @type {string}
     * @memberof ContentVersionDto
     */
    id: string;
    /**
     * 
     * @type {number}
     * @memberof ContentVersionDto
     */
    version: number;
    /**
     * 
     * @type {string}
     * @memberof ContentVersionDto
     */
    title: string;
    /**
     * 
     * @type {string}
     * @memberof ContentVersionDto
     */
    summary: string;
    /**
     * 
     * @type {string}
     * @memberof ContentVersionDto
     */
    body: string;
    /**
     * 
     * @type {string}
     * @memberof ContentVersionDto
     */
    authorId: string;
    /**
     * 
     * @type {object}
     * @memberof ContentVersionDto
     */
    reviewerId?: object;
    /**
     * 
     * @type {object}
     * @memberof ContentVersionDto
     */
    note?: object;
    /**
     * 
     * @type {string}
     * @memberof ContentVersionDto
     */
    createdAt: string;
}
/**
 * 
 * @export
 * @interface ContentVersionListDto
 */
export interface ContentVersionListDto {
    /**
     * 
     * @type {Array<ContentVersionDto>}
     * @memberof ContentVersionListDto
     */
    items: Array<ContentVersionDto>;
    /**
     * 
     * @type {number}
     * @memberof ContentVersionListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface CsReplyCheckRequestDto
 */
export interface CsReplyCheckRequestDto {
    /**
     * 客服话术原文（1–20000 字，原文不落库）
     * @type {string}
     * @memberof CsReplyCheckRequestDto
     */
    text: string;
    /**
     * 工单/订单等业务对象 ID（用于命中记录复核）
     * @type {string}
     * @memberof CsReplyCheckRequestDto
     */
    subjectId?: string;
}
/**
 * 
 * @export
 * @interface DeletionRequestDto
 */
export interface DeletionRequestDto {
    /**
     * 注销申请状态
     * @type {string}
     * @memberof DeletionRequestDto
     */
    status: DeletionRequestDtoStatusEnum;
    /**
     * 申请原因（用户填写，可为 null）
     * @type {string}
     * @memberof DeletionRequestDto
     */
    reason: string | null;
    /**
     * 申请时间（ISO8601）
     * @type {string}
     * @memberof DeletionRequestDto
     */
    requestedAt: string;
    /**
     * 冷却期截止时间（ISO8601，期内可撤回）
     * @type {string}
     * @memberof DeletionRequestDto
     */
    coolingOffUntil: string;
    /**
     * 撤回时间（ISO8601，未撤回为 null）
     * @type {string}
     * @memberof DeletionRequestDto
     */
    cancelledAt: string | null;
    /**
     * 清理完成时间（ISO8601，未完成为 null）
     * @type {string}
     * @memberof DeletionRequestDto
     */
    completedAt: string | null;
}


/**
 * @export
 */
export const DeletionRequestDtoStatusEnum = {
    Pending: 'pending',
    Cancelled: 'cancelled',
    Completed: 'completed'
} as const;
export type DeletionRequestDtoStatusEnum = typeof DeletionRequestDtoStatusEnum[keyof typeof DeletionRequestDtoStatusEnum];

/**
 * 
 * @export
 * @interface DeletionStatusResponseDto
 */
export interface DeletionStatusResponseDto {
    /**
     * 最近一次注销申请（从未申请为 null）
     * @type {DeletionRequestDto}
     * @memberof DeletionStatusResponseDto
     */
    item: DeletionRequestDto | null;
}
/**
 * 
 * @export
 * @interface ErrorEventDtoClass
 */
export interface ErrorEventDtoClass {
    /**
     * 上报事件 id
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    id: string;
    /**
     * 事件时间（ISO）
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    timestamp: string;
    /**
     * 关联请求 id（响应头 x-request-id）
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    requestId?: string;
    /**
     * HTTP 方法
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    method: string;
    /**
     * 请求路径（不含 query）
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    path: string;
    /**
     * HTTP 状态码
     * @type {number}
     * @memberof ErrorEventDtoClass
     */
    statusCode: number;
    /**
     * 统一错误码
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    code: string;
    /**
     * 异常类型名
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    errorType: string;
    /**
     * 对外安全错误信息（不含内部原文）
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    message: string;
    /**
     * 请求端类型
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    client?: string;
    /**
     * 登录用户 id（未登录为空）
     * @type {string}
     * @memberof ErrorEventDtoClass
     */
    userId?: string;
}
/**
 * 
 * @export
 * @interface ErrorEventsResponseDtoClass
 */
export interface ErrorEventsResponseDtoClass {
    /**
     * 错误事件（新的在前）
     * @type {Array<ErrorEventDtoClass>}
     * @memberof ErrorEventsResponseDtoClass
     */
    items: Array<ErrorEventDtoClass>;
    /**
     * 本次返回条数
     * @type {number}
     * @memberof ErrorEventsResponseDtoClass
     */
    total: number;
}
/**
 * 
 * @export
 * @interface FeatureSwitchDto
 */
export interface FeatureSwitchDto {
    /**
     * 
     * @type {string}
     * @memberof FeatureSwitchDto
     */
    key: string;
    /**
     * 
     * @type {boolean}
     * @memberof FeatureSwitchDto
     */
    enabled: boolean;
    /**
     * 
     * @type {string}
     * @memberof FeatureSwitchDto
     */
    updatedAt: string;
}
/**
 * 
 * @export
 * @interface FeatureSwitchListDto
 */
export interface FeatureSwitchListDto {
    /**
     * 
     * @type {Array<FeatureSwitchDto>}
     * @memberof FeatureSwitchListDto
     */
    items: Array<FeatureSwitchDto>;
}
/**
 * 
 * @export
 * @interface FoodDto
 */
export interface FoodDto {
    /**
     * 白名单 code
     * @type {string}
     * @memberof FoodDto
     */
    code: string;
    /**
     * 食材通用名（不含品牌）
     * @type {string}
     * @memberof FoodDto
     */
    name: string;
    /**
     * 目录分类
     * @type {string}
     * @memberof FoodDto
     */
    category: string | null;
}
/**
 * 
 * @export
 * @interface FoodListDto
 */
export interface FoodListDto {
    /**
     * 
     * @type {Array<FoodDto>}
     * @memberof FoodListDto
     */
    items: Array<FoodDto>;
}
/**
 * 
 * @export
 * @interface FunnelStepDtoClass
 */
export interface FunnelStepDtoClass {
    /**
     * 漏斗步骤
     * @type {string}
     * @memberof FunnelStepDtoClass
     */
    step: FunnelStepDtoClassStepEnum;
    /**
     * 该步骤事件/订单数
     * @type {number}
     * @memberof FunnelStepDtoClass
     */
    count: number;
    /**
     * 相对第一步（浏览）的转化率，0–1
     * @type {number}
     * @memberof FunnelStepDtoClass
     */
    conversionRate: number;
}


/**
 * @export
 */
export const FunnelStepDtoClassStepEnum = {
    View: 'view',
    Order: 'order',
    Paid: 'paid'
} as const;
export type FunnelStepDtoClassStepEnum = typeof FunnelStepDtoClassStepEnum[keyof typeof FunnelStepDtoClassStepEnum];

/**
 * 
 * @export
 * @interface HealthResponseDto
 */
export interface HealthResponseDto {
    /**
     * 
     * @type {string}
     * @memberof HealthResponseDto
     */
    status: string;
    /**
     * 
     * @type {string}
     * @memberof HealthResponseDto
     */
    timestamp: string;
}
/**
 * 
 * @export
 * @interface InvoiceDto
 */
export interface InvoiceDto {
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    invoiceNo: string;
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    orderId: string;
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    titleType: InvoiceDtoTitleTypeEnum;
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    title: string;
    /**
     * 
     * @type {object}
     * @memberof InvoiceDto
     */
    taxNo?: object;
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    email: string;
    /**
     * 
     * @type {object}
     * @memberof InvoiceDto
     */
    phone?: object;
    /**
     * 开票金额（分），服务端计算（S1）
     * @type {number}
     * @memberof InvoiceDto
     */
    amountCents: number;
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    status: InvoiceDtoStatusEnum;
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    provider: string;
    /**
     * 
     * @type {object}
     * @memberof InvoiceDto
     */
    providerInvoiceNo?: object;
    /**
     * 
     * @type {object}
     * @memberof InvoiceDto
     */
    downloadUrl?: object;
    /**
     * 
     * @type {object}
     * @memberof InvoiceDto
     */
    failReason?: object;
    /**
     * 
     * @type {string}
     * @memberof InvoiceDto
     */
    appliedAt: string;
    /**
     * 
     * @type {object}
     * @memberof InvoiceDto
     */
    issuedAt?: object;
}


/**
 * @export
 */
export const InvoiceDtoTitleTypeEnum = {
    Personal: 'personal',
    Company: 'company'
} as const;
export type InvoiceDtoTitleTypeEnum = typeof InvoiceDtoTitleTypeEnum[keyof typeof InvoiceDtoTitleTypeEnum];

/**
 * @export
 */
export const InvoiceDtoStatusEnum = {
    Applied: 'applied',
    Issuing: 'issuing',
    Issued: 'issued',
    Failed: 'failed',
    Cancelled: 'cancelled'
} as const;
export type InvoiceDtoStatusEnum = typeof InvoiceDtoStatusEnum[keyof typeof InvoiceDtoStatusEnum];

/**
 * 
 * @export
 * @interface LabelGroupDto
 */
export interface LabelGroupDto {
    /**
     * 3D 标注部位
     * @type {string}
     * @memberof LabelGroupDto
     */
    bodyPart: LabelGroupDtoBodyPartEnum;
    /**
     * 部位中文名
     * @type {string}
     * @memberof LabelGroupDto
     */
    bodyPartLabel: string;
    /**
     * 该部位标签总数（分页前）
     * @type {number}
     * @memberof LabelGroupDto
     */
    total: number;
    /**
     * 是否因每部位上限（3）被折叠
     * @type {boolean}
     * @memberof LabelGroupDto
     */
    truncated: boolean;
    /**
     * 
     * @type {Array<LabelItemDto>}
     * @memberof LabelGroupDto
     */
    items: Array<LabelItemDto>;
}


/**
 * @export
 */
export const LabelGroupDtoBodyPartEnum = {
    FullBody: 'full_body',
    Limbs: 'limbs',
    Abdomen: 'abdomen',
    HandsFeet: 'hands_feet',
    Mouth: 'mouth',
    Chest: 'chest',
    Face: 'face',
    Skin: 'skin',
    LowerAbdomen: 'lower_abdomen',
    Nose: 'nose',
    Emotion: 'emotion'
} as const;
export type LabelGroupDtoBodyPartEnum = typeof LabelGroupDtoBodyPartEnum[keyof typeof LabelGroupDtoBodyPartEnum];

/**
 * 
 * @export
 * @interface LabelGroupsDto
 */
export interface LabelGroupsDto {
    /**
     * 
     * @type {Array<LabelGroupDto>}
     * @memberof LabelGroupsDto
     */
    groups: Array<LabelGroupDto>;
}
/**
 * 
 * @export
 * @interface LabelItemDto
 */
export interface LabelItemDto {
    /**
     * 题序
     * @type {number}
     * @memberof LabelItemDto
     */
    seq: number;
    /**
     * 体质维度
     * @type {string}
     * @memberof LabelItemDto
     */
    dimension: string;
    /**
     * 标签短语 code（库内值）
     * @type {string}
     * @memberof LabelItemDto
     */
    phraseCode: string;
    /**
     * 标签文字（表现描述，禁证候名）
     * @type {string}
     * @memberof LabelItemDto
     */
    labelText: string;
}
/**
 * 
 * @export
 * @interface LabelMappingDto
 */
export interface LabelMappingDto {
    /**
     * 题序
     * @type {number}
     * @memberof LabelMappingDto
     */
    seq: number;
    /**
     * 体质维度
     * @type {string}
     * @memberof LabelMappingDto
     */
    dimension: string;
    /**
     * 标签短语 code（库内值）
     * @type {string}
     * @memberof LabelMappingDto
     */
    phraseCode: string;
    /**
     * 标签文字（表现描述，禁证候名）
     * @type {string}
     * @memberof LabelMappingDto
     */
    labelText: string;
    /**
     * 3D 标注部位
     * @type {string}
     * @memberof LabelMappingDto
     */
    bodyPart: LabelMappingDtoBodyPartEnum;
    /**
     * 部位中文名
     * @type {string}
     * @memberof LabelMappingDto
     */
    bodyPartLabel: string;
}


/**
 * @export
 */
export const LabelMappingDtoBodyPartEnum = {
    FullBody: 'full_body',
    Limbs: 'limbs',
    Abdomen: 'abdomen',
    HandsFeet: 'hands_feet',
    Mouth: 'mouth',
    Chest: 'chest',
    Face: 'face',
    Skin: 'skin',
    LowerAbdomen: 'lower_abdomen',
    Nose: 'nose',
    Emotion: 'emotion'
} as const;
export type LabelMappingDtoBodyPartEnum = typeof LabelMappingDtoBodyPartEnum[keyof typeof LabelMappingDtoBodyPartEnum];

/**
 * 
 * @export
 * @interface LabelPhraseDto
 */
export interface LabelPhraseDto {
    /**
     * 短语 code（库内值）
     * @type {string}
     * @memberof LabelPhraseDto
     */
    code: string;
    /**
     * 短语文字（表现描述，禁证候名）
     * @type {string}
     * @memberof LabelPhraseDto
     */
    text: string;
}
/**
 * 
 * @export
 * @interface LabelPhraseListDto
 */
export interface LabelPhraseListDto {
    /**
     * 
     * @type {Array<LabelPhraseDto>}
     * @memberof LabelPhraseListDto
     */
    items: Array<LabelPhraseDto>;
}
/**
 * 
 * @export
 * @interface LabelUpdateResponseDto
 */
export interface LabelUpdateResponseDto {
    /**
     * 变更前映射（首次配置为 null）
     * @type {LabelMappingDto}
     * @memberof LabelUpdateResponseDto
     */
    before: LabelMappingDto | null;
    /**
     * 变更后映射
     * @type {LabelMappingDto}
     * @memberof LabelUpdateResponseDto
     */
    after: LabelMappingDto;
}
/**
 * 
 * @export
 * @interface LogisticsDto
 */
export interface LogisticsDto {
    /**
     * 
     * @type {ShipmentDto}
     * @memberof LogisticsDto
     */
    shipment: ShipmentDto;
    /**
     * 
     * @type {string}
     * @memberof LogisticsDto
     */
    status: LogisticsDtoStatusEnum;
    /**
     * 
     * @type {Array<LogisticsEventDto>}
     * @memberof LogisticsDto
     */
    events: Array<LogisticsEventDto>;
}


/**
 * @export
 */
export const LogisticsDtoStatusEnum = {
    Shipped: 'shipped',
    InTransit: 'in_transit',
    Delivered: 'delivered',
    Returned: 'returned'
} as const;
export type LogisticsDtoStatusEnum = typeof LogisticsDtoStatusEnum[keyof typeof LogisticsDtoStatusEnum];

/**
 * 
 * @export
 * @interface LogisticsEventDto
 */
export interface LogisticsEventDto {
    /**
     * 事件时间（ISO）
     * @type {string}
     * @memberof LogisticsEventDto
     */
    at: string;
    /**
     * 
     * @type {string}
     * @memberof LogisticsEventDto
     */
    description: string;
    /**
     * 
     * @type {object}
     * @memberof LogisticsEventDto
     */
    location?: object;
}
/**
 * 
 * @export
 * @interface LogoutResponseDto
 */
export interface LogoutResponseDto {
    /**
     * 是否已撤销会话
     * @type {boolean}
     * @memberof LogoutResponseDto
     */
    ok: boolean;
}
/**
 * 
 * @export
 * @interface MeResponseDto
 */
export interface MeResponseDto {
    /**
     * 内部用户 ID
     * @type {string}
     * @memberof MeResponseDto
     */
    userId: string;
    /**
     * 会话 ID
     * @type {string}
     * @memberof MeResponseDto
     */
    sessionId: string;
}
/**
 * 
 * @export
 * @interface MetricsOverviewDtoClass
 */
export interface MetricsOverviewDtoClass {
    /**
     * 统计区间起点（ISO）
     * @type {string}
     * @memberof MetricsOverviewDtoClass
     */
    from: string;
    /**
     * 统计区间终点（ISO）
     * @type {string}
     * @memberof MetricsOverviewDtoClass
     */
    to: string;
    /**
     * GMV（分）：已成交订单实付金额合计
     * @type {number}
     * @memberof MetricsOverviewDtoClass
     */
    gmvCents: number;
    /**
     * 窗口内创建订单总数
     * @type {number}
     * @memberof MetricsOverviewDtoClass
     */
    orderCount: number;
    /**
     * 支付订单数（有 paidAt）
     * @type {number}
     * @memberof MetricsOverviewDtoClass
     */
    paidOrderCount: number;
    /**
     * 各状态订单数
     * @type {object}
     * @memberof MetricsOverviewDtoClass
     */
    ordersByStatus: object;
    /**
     * 评测会话总数
     * @type {number}
     * @memberof MetricsOverviewDtoClass
     */
    assessmentSessions: number;
    /**
     * 已提交评测会话数
     * @type {number}
     * @memberof MetricsOverviewDtoClass
     */
    submittedSessions: number;
    /**
     * 评测完成率（0–1）
     * @type {number}
     * @memberof MetricsOverviewDtoClass
     */
    assessmentCompletionRate: number;
    /**
     * 报告完成率（0–1）
     * @type {number}
     * @memberof MetricsOverviewDtoClass
     */
    reportCompletionRate: number;
    /**
     * 转化漏斗：浏览 → 下单 → 支付
     * @type {Array<FunnelStepDtoClass>}
     * @memberof MetricsOverviewDtoClass
     */
    funnel: Array<FunnelStepDtoClass>;
}
/**
 * 
 * @export
 * @interface MetricsSnapshotDtoClass
 */
export interface MetricsSnapshotDtoClass {
    /**
     * 快照生成时间（ISO）
     * @type {string}
     * @memberof MetricsSnapshotDtoClass
     */
    generatedAt: string;
    /**
     * 窗口内请求总数
     * @type {number}
     * @memberof MetricsSnapshotDtoClass
     */
    total: number;
    /**
     * 按状态档位分布
     * @type {StatusClassesDtoClass}
     * @memberof MetricsSnapshotDtoClass
     */
    statusClasses: StatusClassesDtoClass;
    /**
     * 5xx 占比（0–1）
     * @type {number}
     * @memberof MetricsSnapshotDtoClass
     */
    errorRate: number;
    /**
     * 平均耗时（毫秒）
     * @type {number}
     * @memberof MetricsSnapshotDtoClass
     */
    avgLatencyMs: number;
    /**
     * P95 耗时（毫秒）
     * @type {number}
     * @memberof MetricsSnapshotDtoClass
     */
    p95LatencyMs: number;
    /**
     * 请求量前 5 的路径
     * @type {Array<TopPathDtoClass>}
     * @memberof MetricsSnapshotDtoClass
     */
    topPaths: Array<TopPathDtoClass>;
}
/**
 * 
 * @export
 * @interface ModelRegistrationDto
 */
export interface ModelRegistrationDto {
    /**
     * 所使用模型名称
     * @type {string}
     * @memberof ModelRegistrationDto
     */
    modelName: string;
    /**
     * 模型备案号或上线编号
     * @type {string}
     * @memberof ModelRegistrationDto
     */
    filingNo: string;
    /**
     * 生成式AI应用登记信息
     * @type {string}
     * @memberof ModelRegistrationDto
     */
    registrationNo: string;
    /**
     * 登记说明
     * @type {string}
     * @memberof ModelRegistrationDto
     */
    note: string;
}
/**
 * 
 * @export
 * @interface OrderDto
 */
export interface OrderDto {
    /**
     * 
     * @type {string}
     * @memberof OrderDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof OrderDto
     */
    orderNo: string;
    /**
     * 
     * @type {string}
     * @memberof OrderDto
     */
    status: OrderDtoStatusEnum;
    /**
     * 商品金额合计（分），服务端计算（S1）
     * @type {number}
     * @memberof OrderDto
     */
    totalAmountCents: number;
    /**
     * 累计已退款金额（分）
     * @type {number}
     * @memberof OrderDto
     */
    refundedAmountCents: number;
    /**
     * 收货人姓名快照
     * @type {string}
     * @memberof OrderDto
     */
    receiverName: string;
    /**
     * 收货手机号快照
     * @type {string}
     * @memberof OrderDto
     */
    receiverPhone: string;
    /**
     * 收货地址快照
     * @type {string}
     * @memberof OrderDto
     */
    receiverAddress: string;
    /**
     * 
     * @type {object}
     * @memberof OrderDto
     */
    remark?: object;
    /**
     * 
     * @type {Array<OrderItemDto>}
     * @memberof OrderDto
     */
    items: Array<OrderItemDto>;
    /**
     * 
     * @type {string}
     * @memberof OrderDto
     */
    createdAt: string;
    /**
     * 
     * @type {object}
     * @memberof OrderDto
     */
    paidAt?: object;
    /**
     * 
     * @type {object}
     * @memberof OrderDto
     */
    shippedAt?: object;
    /**
     * 
     * @type {object}
     * @memberof OrderDto
     */
    completedAt?: object;
    /**
     * 
     * @type {object}
     * @memberof OrderDto
     */
    cancelledAt?: object;
}


/**
 * @export
 */
export const OrderDtoStatusEnum = {
    PendingPayment: 'pending_payment',
    Paid: 'paid',
    Shipped: 'shipped',
    Completed: 'completed',
    Cancelled: 'cancelled',
    Refunding: 'refunding',
    Refunded: 'refunded'
} as const;
export type OrderDtoStatusEnum = typeof OrderDtoStatusEnum[keyof typeof OrderDtoStatusEnum];

/**
 * 
 * @export
 * @interface OrderItemDto
 */
export interface OrderItemDto {
    /**
     * 
     * @type {string}
     * @memberof OrderItemDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof OrderItemDto
     */
    productId: string;
    /**
     * 
     * @type {string}
     * @memberof OrderItemDto
     */
    skuId: string;
    /**
     * 下单时的商品标题快照
     * @type {string}
     * @memberof OrderItemDto
     */
    productTitle: string;
    /**
     * 下单时的规格快照
     * @type {string}
     * @memberof OrderItemDto
     */
    spec: string;
    /**
     * 下单时的单价快照（分）
     * @type {number}
     * @memberof OrderItemDto
     */
    unitPriceCents: number;
    /**
     * 
     * @type {number}
     * @memberof OrderItemDto
     */
    quantity: number;
    /**
     * 
     * @type {number}
     * @memberof OrderItemDto
     */
    subtotalCents: number;
    /**
     * 
     * @type {object}
     * @memberof OrderItemDto
     */
    imageKey?: object;
    /**
     * 累计已退数量（≤ quantity）
     * @type {number}
     * @memberof OrderItemDto
     */
    refundedQuantity: number;
}
/**
 * 
 * @export
 * @interface OrderListDto
 */
export interface OrderListDto {
    /**
     * 
     * @type {Array<OrderDto>}
     * @memberof OrderListDto
     */
    items: Array<OrderDto>;
    /**
     * 
     * @type {number}
     * @memberof OrderListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface OrderPreviewDto
 */
export interface OrderPreviewDto {
    /**
     * 单商户自营，销售方恒为平台主体
     * @type {string}
     * @memberof OrderPreviewDto
     */
    seller: string;
    /**
     * 
     * @type {Array<OrderPreviewItemDto>}
     * @memberof OrderPreviewDto
     */
    items: Array<OrderPreviewItemDto>;
    /**
     * 合计金额（分），服务端计算（S1）
     * @type {number}
     * @memberof OrderPreviewDto
     */
    totalAmountCents: number;
}
/**
 * 
 * @export
 * @interface OrderPreviewItemDto
 */
export interface OrderPreviewItemDto {
    /**
     * 
     * @type {string}
     * @memberof OrderPreviewItemDto
     */
    skuId: string;
    /**
     * 
     * @type {string}
     * @memberof OrderPreviewItemDto
     */
    productId: string;
    /**
     * 
     * @type {string}
     * @memberof OrderPreviewItemDto
     */
    productTitle: string;
    /**
     * 
     * @type {string}
     * @memberof OrderPreviewItemDto
     */
    spec: string;
    /**
     * 服务端单价（分）
     * @type {number}
     * @memberof OrderPreviewItemDto
     */
    unitPriceCents: number;
    /**
     * 
     * @type {number}
     * @memberof OrderPreviewItemDto
     */
    quantity: number;
    /**
     * 
     * @type {number}
     * @memberof OrderPreviewItemDto
     */
    subtotalCents: number;
    /**
     * 
     * @type {object}
     * @memberof OrderPreviewItemDto
     */
    imageKey?: object;
}
/**
 * 
 * @export
 * @interface PaymentCallbackAckDto
 */
export interface PaymentCallbackAckDto {
    /**
     * 回调应答码（微信要求 200 + SUCCESS）
     * @type {string}
     * @memberof PaymentCallbackAckDto
     */
    code: PaymentCallbackAckDtoCodeEnum;
}


/**
 * @export
 */
export const PaymentCallbackAckDtoCodeEnum = {
    Success: 'SUCCESS'
} as const;
export type PaymentCallbackAckDtoCodeEnum = typeof PaymentCallbackAckDtoCodeEnum[keyof typeof PaymentCallbackAckDtoCodeEnum];

/**
 * 
 * @export
 * @interface PaymentDto
 */
export interface PaymentDto {
    /**
     * 
     * @type {string}
     * @memberof PaymentDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof PaymentDto
     */
    paymentNo: string;
    /**
     * 
     * @type {string}
     * @memberof PaymentDto
     */
    orderId: string;
    /**
     * 
     * @type {string}
     * @memberof PaymentDto
     */
    orderNo: string;
    /**
     * 
     * @type {string}
     * @memberof PaymentDto
     */
    channel: PaymentDtoChannelEnum;
    /**
     * 
     * @type {string}
     * @memberof PaymentDto
     */
    tradeType: PaymentDtoTradeTypeEnum;
    /**
     * 金额（分）：取自订单，客户端不可指定（S1）
     * @type {number}
     * @memberof PaymentDto
     */
    amountCents: number;
    /**
     * 
     * @type {string}
     * @memberof PaymentDto
     */
    status: PaymentDtoStatusEnum;
    /**
     * 第三方交易号（Mock 为 MOCK-<paymentNo>）
     * @type {object}
     * @memberof PaymentDto
     */
    providerTradeNo?: object;
    /**
     * 调起支付参数（Mock 为占位参数）
     * @type {object}
     * @memberof PaymentDto
     */
    payParams?: object;
    /**
     * 
     * @type {object}
     * @memberof PaymentDto
     */
    failReason?: object;
    /**
     * 
     * @type {string}
     * @memberof PaymentDto
     */
    createdAt: string;
    /**
     * 
     * @type {object}
     * @memberof PaymentDto
     */
    paidAt?: object;
    /**
     * 
     * @type {object}
     * @memberof PaymentDto
     */
    closedAt?: object;
}


/**
 * @export
 */
export const PaymentDtoChannelEnum = {
    Wechat: 'wechat',
    Alipay: 'alipay',
    Mock: 'mock'
} as const;
export type PaymentDtoChannelEnum = typeof PaymentDtoChannelEnum[keyof typeof PaymentDtoChannelEnum];

/**
 * @export
 */
export const PaymentDtoTradeTypeEnum = {
    App: 'APP',
    Jsapi: 'JSAPI'
} as const;
export type PaymentDtoTradeTypeEnum = typeof PaymentDtoTradeTypeEnum[keyof typeof PaymentDtoTradeTypeEnum];

/**
 * @export
 */
export const PaymentDtoStatusEnum = {
    Pending: 'pending',
    Succeeded: 'succeeded',
    Failed: 'failed',
    Closed: 'closed'
} as const;
export type PaymentDtoStatusEnum = typeof PaymentDtoStatusEnum[keyof typeof PaymentDtoStatusEnum];

/**
 * 
 * @export
 * @interface PaymentReconcileErrorDto
 */
export interface PaymentReconcileErrorDto {
    /**
     * 
     * @type {string}
     * @memberof PaymentReconcileErrorDto
     */
    paymentNo: string;
    /**
     * 
     * @type {string}
     * @memberof PaymentReconcileErrorDto
     */
    message: string;
}
/**
 * 
 * @export
 * @interface PaymentReconcileMismatchDto
 */
export interface PaymentReconcileMismatchDto {
    /**
     * 
     * @type {string}
     * @memberof PaymentReconcileMismatchDto
     */
    paymentNo: string;
    /**
     * 
     * @type {string}
     * @memberof PaymentReconcileMismatchDto
     */
    localStatus: string;
    /**
     * 
     * @type {string}
     * @memberof PaymentReconcileMismatchDto
     */
    providerStatus: string;
}
/**
 * 
 * @export
 * @interface PaymentReconcileResultDto
 */
export interface PaymentReconcileResultDto {
    /**
     * 
     * @type {string}
     * @memberof PaymentReconcileResultDto
     */
    date: string;
    /**
     * 
     * @type {string}
     * @memberof PaymentReconcileResultDto
     */
    channel: string;
    /**
     * Mock 通道无对账单时明确跳过（不误报差异）
     * @type {boolean}
     * @memberof PaymentReconcileResultDto
     */
    skipped: boolean;
    /**
     * 
     * @type {object}
     * @memberof PaymentReconcileResultDto
     */
    reason?: object;
    /**
     * 
     * @type {number}
     * @memberof PaymentReconcileResultDto
     */
    localTotal: number;
    /**
     * 
     * @type {number}
     * @memberof PaymentReconcileResultDto
     */
    localSucceeded: number;
    /**
     * 
     * @type {number}
     * @memberof PaymentReconcileResultDto
     */
    localPending: number;
    /**
     * 
     * @type {number}
     * @memberof PaymentReconcileResultDto
     */
    checked: number;
    /**
     * 
     * @type {number}
     * @memberof PaymentReconcileResultDto
     */
    matched: number;
    /**
     * 
     * @type {Array<PaymentReconcileMismatchDto>}
     * @memberof PaymentReconcileResultDto
     */
    mismatches: Array<PaymentReconcileMismatchDto>;
    /**
     * 
     * @type {Array<PaymentReconcileErrorDto>}
     * @memberof PaymentReconcileResultDto
     */
    errors: Array<PaymentReconcileErrorDto>;
}
/**
 * 
 * @export
 * @interface PrivacyCollectedItemDto
 */
export interface PrivacyCollectedItemDto {
    /**
     * 信息类别
     * @type {string}
     * @memberof PrivacyCollectedItemDto
     */
    category: string;
    /**
     * 采集字段
     * @type {string}
     * @memberof PrivacyCollectedItemDto
     */
    fields: string;
    /**
     * 处理目的
     * @type {string}
     * @memberof PrivacyCollectedItemDto
     */
    purpose: string;
    /**
     * 必要性 / 同意要求
     * @type {string}
     * @memberof PrivacyCollectedItemDto
     */
    necessity: string;
    /**
     * 保存期限
     * @type {string}
     * @memberof PrivacyCollectedItemDto
     */
    retention: string;
}
/**
 * 
 * @export
 * @interface PrivacyPolicyResponseDto
 */
export interface PrivacyPolicyResponseDto {
    /**
     * 隐私政策版本（与 agreement_version 中 privacy_policy 版本一致）
     * @type {string}
     * @memberof PrivacyPolicyResponseDto
     */
    version: string;
    /**
     * 生效时间（ISO 8601）
     * @type {string}
     * @memberof PrivacyPolicyResponseDto
     */
    effectiveAt: string;
    /**
     * 标题
     * @type {string}
     * @memberof PrivacyPolicyResponseDto
     */
    title: string;
    /**
     * 引言
     * @type {string}
     * @memberof PrivacyPolicyResponseDto
     */
    intro: string;
    /**
     * 正文小节
     * @type {Array<PrivacySectionDto>}
     * @memberof PrivacyPolicyResponseDto
     */
    sections: Array<PrivacySectionDto>;
    /**
     * 按类别列明的收集项
     * @type {Array<PrivacyCollectedItemDto>}
     * @memberof PrivacyPolicyResponseDto
     */
    collectedItems: Array<PrivacyCollectedItemDto>;
    /**
     * SDK 总体声明
     * @type {string}
     * @memberof PrivacyPolicyResponseDto
     */
    sdkStatement: string;
    /**
     * 随包 SDK / 运行库清单
     * @type {Array<PrivacySdkDto>}
     * @memberof PrivacyPolicyResponseDto
     */
    sdks: Array<PrivacySdkDto>;
    /**
     * 用户权利与行使路径
     * @type {Array<PrivacyRightDto>}
     * @memberof PrivacyPolicyResponseDto
     */
    rights: Array<PrivacyRightDto>;
    /**
     * 联系方式
     * @type {string}
     * @memberof PrivacyPolicyResponseDto
     */
    contact: string;
    /**
     * 演示声明
     * @type {string}
     * @memberof PrivacyPolicyResponseDto
     */
    disclaimer: string;
}
/**
 * 
 * @export
 * @interface PrivacyRightDto
 */
export interface PrivacyRightDto {
    /**
     * 权利名称
     * @type {string}
     * @memberof PrivacyRightDto
     */
    title: string;
    /**
     * 行使方式
     * @type {string}
     * @memberof PrivacyRightDto
     */
    description: string;
}
/**
 * 
 * @export
 * @interface PrivacySdkDto
 */
export interface PrivacySdkDto {
    /**
     * SDK / 运行库名称
     * @type {string}
     * @memberof PrivacySdkDto
     */
    name: string;
    /**
     * 提供方
     * @type {string}
     * @memberof PrivacySdkDto
     */
    provider: string;
    /**
     * 用途
     * @type {string}
     * @memberof PrivacySdkDto
     */
    purpose: string;
    /**
     * 采集字段（无则明确写「不采集」）
     * @type {string}
     * @memberof PrivacySdkDto
     */
    fields: string;
    /**
     * 补充说明
     * @type {string}
     * @memberof PrivacySdkDto
     */
    note: string;
}
/**
 * 
 * @export
 * @interface PrivacySectionDto
 */
export interface PrivacySectionDto {
    /**
     * 小节标题
     * @type {string}
     * @memberof PrivacySectionDto
     */
    heading: string;
    /**
     * 小节正文
     * @type {string}
     * @memberof PrivacySectionDto
     */
    body: string;
}
/**
 * 
 * @export
 * @interface ProductCardDto
 */
export interface ProductCardDto {
    /**
     * 
     * @type {string}
     * @memberof ProductCardDto
     */
    productId: string;
    /**
     * 只显示商品名、规格、价格，不带功效话术
     * @type {string}
     * @memberof ProductCardDto
     */
    title: string;
    /**
     * 
     * @type {object}
     * @memberof ProductCardDto
     */
    spec?: object;
    /**
     * 
     * @type {number}
     * @memberof ProductCardDto
     */
    priceCents: number;
}
/**
 * 
 * @export
 * @interface ProductCategoryDto
 */
export interface ProductCategoryDto {
    /**
     * 
     * @type {string}
     * @memberof ProductCategoryDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof ProductCategoryDto
     */
    code: string;
    /**
     * 
     * @type {string}
     * @memberof ProductCategoryDto
     */
    name: string;
    /**
     * 
     * @type {object}
     * @memberof ProductCategoryDto
     */
    parentId?: object;
    /**
     * 
     * @type {number}
     * @memberof ProductCategoryDto
     */
    sortOrder: number;
    /**
     * 
     * @type {boolean}
     * @memberof ProductCategoryDto
     */
    enabled: boolean;
    /**
     * 
     * @type {string}
     * @memberof ProductCategoryDto
     */
    createdAt: string;
    /**
     * 
     * @type {string}
     * @memberof ProductCategoryDto
     */
    updatedAt: string;
}
/**
 * 
 * @export
 * @interface ProductCategoryListDto
 */
export interface ProductCategoryListDto {
    /**
     * 
     * @type {Array<ProductCategoryDto>}
     * @memberof ProductCategoryListDto
     */
    items: Array<ProductCategoryDto>;
}
/**
 * 
 * @export
 * @interface ProductDto
 */
export interface ProductDto {
    /**
     * 
     * @type {string}
     * @memberof ProductDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof ProductDto
     */
    code: string;
    /**
     * 
     * @type {string}
     * @memberof ProductDto
     */
    title: string;
    /**
     * 
     * @type {object}
     * @memberof ProductDto
     */
    sellingPoint?: object;
    /**
     * 
     * @type {string}
     * @memberof ProductDto
     */
    detail: string;
    /**
     * 
     * @type {string}
     * @memberof ProductDto
     */
    status: ProductDtoStatusEnum;
    /**
     * 
     * @type {Array<ProductImageDto>}
     * @memberof ProductDto
     */
    images: Array<ProductImageDto>;
    /**
     * 
     * @type {{ [key: string]: string; }}
     * @memberof ProductDto
     */
    attributes: { [key: string]: string; };
    /**
     * 归属分类 id（T3.2）
     * @type {object}
     * @memberof ProductDto
     */
    categoryId?: object;
    /**
     * 归属分类名称（展示用）
     * @type {object}
     * @memberof ProductDto
     */
    categoryName?: object;
    /**
     * 客观属性标签（T3.2）
     * @type {Array<ProductTagRefDto>}
     * @memberof ProductDto
     */
    tags: Array<ProductTagRefDto>;
    /**
     * 
     * @type {Array<SkuDto>}
     * @memberof ProductDto
     */
    skus: Array<SkuDto>;
    /**
     * 
     * @type {string}
     * @memberof ProductDto
     */
    createdAt: string;
    /**
     * 
     * @type {string}
     * @memberof ProductDto
     */
    updatedAt: string;
}


/**
 * @export
 */
export const ProductDtoStatusEnum = {
    Draft: 'draft',
    OnSale: 'on_sale',
    OffShelf: 'off_shelf'
} as const;
export type ProductDtoStatusEnum = typeof ProductDtoStatusEnum[keyof typeof ProductDtoStatusEnum];

/**
 * 
 * @export
 * @interface ProductImageDto
 */
export interface ProductImageDto {
    /**
     * 对象存储 key（私有桶，不公开读）
     * @type {string}
     * @memberof ProductImageDto
     */
    key: string;
    /**
     * 签名 URL（有效期 24h）
     * @type {string}
     * @memberof ProductImageDto
     */
    url: string;
}
/**
 * 
 * @export
 * @interface ProductImageUploadResultDto
 */
export interface ProductImageUploadResultDto {
    /**
     * 
     * @type {string}
     * @memberof ProductImageUploadResultDto
     */
    key: string;
    /**
     * 
     * @type {string}
     * @memberof ProductImageUploadResultDto
     */
    url: string;
    /**
     * 
     * @type {number}
     * @memberof ProductImageUploadResultDto
     */
    size: number;
    /**
     * 
     * @type {string}
     * @memberof ProductImageUploadResultDto
     */
    contentType: string;
}
/**
 * 
 * @export
 * @interface ProductListDto
 */
export interface ProductListDto {
    /**
     * 
     * @type {Array<ProductDto>}
     * @memberof ProductListDto
     */
    items: Array<ProductDto>;
    /**
     * 
     * @type {number}
     * @memberof ProductListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface ProductTagDto
 */
export interface ProductTagDto {
    /**
     * 
     * @type {string}
     * @memberof ProductTagDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof ProductTagDto
     */
    code: string;
    /**
     * 
     * @type {string}
     * @memberof ProductTagDto
     */
    name: string;
    /**
     * 
     * @type {string}
     * @memberof ProductTagDto
     */
    type: ProductTagDtoTypeEnum;
    /**
     * 
     * @type {number}
     * @memberof ProductTagDto
     */
    sortOrder: number;
    /**
     * 
     * @type {boolean}
     * @memberof ProductTagDto
     */
    enabled: boolean;
    /**
     * 
     * @type {string}
     * @memberof ProductTagDto
     */
    createdAt: string;
    /**
     * 
     * @type {string}
     * @memberof ProductTagDto
     */
    updatedAt: string;
}


/**
 * @export
 */
export const ProductTagDtoTypeEnum = {
    Category: 'category',
    Ingredient: 'ingredient',
    Spec: 'spec',
    Process: 'process',
    Taste: 'taste',
    Scene: 'scene',
    Age: 'age'
} as const;
export type ProductTagDtoTypeEnum = typeof ProductTagDtoTypeEnum[keyof typeof ProductTagDtoTypeEnum];

/**
 * 
 * @export
 * @interface ProductTagListDto
 */
export interface ProductTagListDto {
    /**
     * 
     * @type {Array<ProductTagDto>}
     * @memberof ProductTagListDto
     */
    items: Array<ProductTagDto>;
    /**
     * 
     * @type {number}
     * @memberof ProductTagListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface ProductTagRefDto
 */
export interface ProductTagRefDto {
    /**
     * 
     * @type {string}
     * @memberof ProductTagRefDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof ProductTagRefDto
     */
    code: string;
    /**
     * 
     * @type {string}
     * @memberof ProductTagRefDto
     */
    name: string;
    /**
     * 
     * @type {string}
     * @memberof ProductTagRefDto
     */
    type: ProductTagRefDtoTypeEnum;
}


/**
 * @export
 */
export const ProductTagRefDtoTypeEnum = {
    Category: 'category',
    Ingredient: 'ingredient',
    Spec: 'spec',
    Process: 'process',
    Taste: 'taste',
    Scene: 'scene',
    Age: 'age'
} as const;
export type ProductTagRefDtoTypeEnum = typeof ProductTagRefDtoTypeEnum[keyof typeof ProductTagRefDtoTypeEnum];

/**
 * 
 * @export
 * @interface QualificationDocDto
 */
export interface QualificationDocDto {
    /**
     * 证照标识（稳定 key）
     * @type {string}
     * @memberof QualificationDocDto
     */
    key: string;
    /**
     * 证照名称
     * @type {string}
     * @memberof QualificationDocDto
     */
    title: string;
    /**
     * 证照/备案号（演示占位）
     * @type {string}
     * @memberof QualificationDocDto
     */
    number: string;
    /**
     * 证照图占位标识（mock 图，非真实图片地址）
     * @type {string}
     * @memberof QualificationDocDto
     */
    image: string;
    /**
     * 公示说明
     * @type {string}
     * @memberof QualificationDocDto
     */
    note: string;
}
/**
 * 
 * @export
 * @interface QualificationsResponseDto
 */
export interface QualificationsResponseDto {
    /**
     * 固定四项证照/备案：营业执照、食品经营许可、ICP、APP 备案
     * @type {Array<QualificationDocDto>}
     * @memberof QualificationsResponseDto
     */
    docs: Array<QualificationDocDto>;
    /**
     * 生成式AI模型登记与公示
     * @type {ModelRegistrationDto}
     * @memberof QualificationsResponseDto
     */
    modelRegistration: ModelRegistrationDto;
    /**
     * 判定标准依据（关于页与报告页均展示）
     * @type {string}
     * @memberof QualificationsResponseDto
     */
    standard: string;
    /**
     * 演示占位声明
     * @type {string}
     * @memberof QualificationsResponseDto
     */
    disclaimer: string;
}
/**
 * 
 * @export
 * @interface RecommendationDto
 */
export interface RecommendationDto {
    /**
     * 
     * @type {string}
     * @memberof RecommendationDto
     */
    scene: RecommendationDtoSceneEnum;
    /**
     * 模式 1：报告底部食材清单文字入口，不含商品卡片
     * @type {boolean}
     * @memberof RecommendationDto
     */
    ingredientListEntry: boolean;
    /**
     * 
     * @type {Array<ProductCardDto>}
     * @memberof RecommendationDto
     */
    items: Array<ProductCardDto>;
}


/**
 * @export
 */
export const RecommendationDtoSceneEnum = {
    Home: 'home',
    Report: 'report',
    Content: 'content'
} as const;
export type RecommendationDtoSceneEnum = typeof RecommendationDtoSceneEnum[keyof typeof RecommendationDtoSceneEnum];

/**
 * 
 * @export
 * @interface ReportListDto
 */
export interface ReportListDto {
    /**
     * 
     * @type {Array<ReportSnapshotDto>}
     * @memberof ReportListDto
     */
    items: Array<ReportSnapshotDto>;
    /**
     * 总条数
     * @type {number}
     * @memberof ReportListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface ReportSnapshotDetailDto
 */
export interface ReportSnapshotDetailDto {
    /**
     * 快照 ID
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    id: string;
    /**
     * 评测会话 ID
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    assessmentSessionId: string;
    /**
     * 量表版本（会话锁定的版本）
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    scaleVersion: string;
    /**
     * 映射版本（量表版本 + 映射内容指纹）
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    mappingVersion: string;
    /**
     * 建议库版本
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    adviceVersion: string;
    /**
     * 模板版本
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    templateVersion: string;
    /**
     * AI 模型版本（T2.7 接入后填充）
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    aiModelVersion: string | null;
    /**
     * 提示词版本（T2.7 接入后填充）
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    promptVersion: string | null;
    /**
     * 生成时间（ISO8601）
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    generatedAt: string;
    /**
     * 落库时间（ISO8601）
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    createdAt: string;
    /**
     * 渲染后的完整 HTML 快照
     * @type {string}
     * @memberof ReportSnapshotDetailDto
     */
    html: string;
    /**
     * 结论副本（判定结果 + 当时命中的建议 entryCode）
     * @type {object}
     * @memberof ReportSnapshotDetailDto
     */
    conclusion: object;
}
/**
 * 
 * @export
 * @interface ReportSnapshotDto
 */
export interface ReportSnapshotDto {
    /**
     * 快照 ID
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    id: string;
    /**
     * 评测会话 ID
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    assessmentSessionId: string;
    /**
     * 量表版本（会话锁定的版本）
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    scaleVersion: string;
    /**
     * 映射版本（量表版本 + 映射内容指纹）
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    mappingVersion: string;
    /**
     * 建议库版本
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    adviceVersion: string;
    /**
     * 模板版本
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    templateVersion: string;
    /**
     * AI 模型版本（T2.7 接入后填充）
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    aiModelVersion: string | null;
    /**
     * 提示词版本（T2.7 接入后填充）
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    promptVersion: string | null;
    /**
     * 生成时间（ISO8601）
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    generatedAt: string;
    /**
     * 落库时间（ISO8601）
     * @type {string}
     * @memberof ReportSnapshotDto
     */
    createdAt: string;
}
/**
 * 
 * @export
 * @interface ReportTemplateDto
 */
export interface ReportTemplateDto {
    /**
     * 模板版本
     * @type {string}
     * @memberof ReportTemplateDto
     */
    version: string;
    /**
     * 状态
     * @type {string}
     * @memberof ReportTemplateDto
     */
    status: ReportTemplateDtoStatusEnum;
    /**
     * 版式参数
     * @type {object}
     * @memberof ReportTemplateDto
     */
    layout: object;
    /**
     * 版式指纹（发布时计算）
     * @type {string}
     * @memberof ReportTemplateDto
     */
    checksum: string;
    /**
     * 备注
     * @type {string}
     * @memberof ReportTemplateDto
     */
    note: string | null;
    /**
     * 发布时间（ISO8601）
     * @type {string}
     * @memberof ReportTemplateDto
     */
    publishedAt: string | null;
    /**
     * 创建时间（ISO8601）
     * @type {string}
     * @memberof ReportTemplateDto
     */
    createdAt: string;
}


/**
 * @export
 */
export const ReportTemplateDtoStatusEnum = {
    Draft: 'draft',
    Published: 'published'
} as const;
export type ReportTemplateDtoStatusEnum = typeof ReportTemplateDtoStatusEnum[keyof typeof ReportTemplateDtoStatusEnum];

/**
 * 
 * @export
 * @interface ReportTemplateListDto
 */
export interface ReportTemplateListDto {
    /**
     * 
     * @type {Array<ReportTemplateDto>}
     * @memberof ReportTemplateListDto
     */
    items: Array<ReportTemplateDto>;
}
/**
 * 
 * @export
 * @interface ReviewDto
 */
export interface ReviewDto {
    /**
     * 
     * @type {string}
     * @memberof ReviewDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof ReviewDto
     */
    reviewNo: string;
    /**
     * 
     * @type {string}
     * @memberof ReviewDto
     */
    orderId: string;
    /**
     * 
     * @type {string}
     * @memberof ReviewDto
     */
    productId: string;
    /**
     * 
     * @type {string}
     * @memberof ReviewDto
     */
    productTitle: string;
    /**
     * 评分 1–5
     * @type {number}
     * @memberof ReviewDto
     */
    rating: number;
    /**
     * 
     * @type {string}
     * @memberof ReviewDto
     */
    content: string;
    /**
     * 
     * @type {object}
     * @memberof ReviewDto
     */
    reply?: object;
    /**
     * 
     * @type {object}
     * @memberof ReviewDto
     */
    replyBy?: object;
    /**
     * 
     * @type {object}
     * @memberof ReviewDto
     */
    replyAt?: object;
    /**
     * 
     * @type {boolean}
     * @memberof ReviewDto
     */
    hidden: boolean;
    /**
     * 
     * @type {string}
     * @memberof ReviewDto
     */
    createdAt: string;
    /**
     * 仅后台列表返回
     * @type {string}
     * @memberof ReviewDto
     */
    userId?: string;
}
/**
 * 
 * @export
 * @interface ReviewListDto
 */
export interface ReviewListDto {
    /**
     * 
     * @type {Array<ReviewDto>}
     * @memberof ReviewListDto
     */
    items: Array<ReviewDto>;
    /**
     * 
     * @type {number}
     * @memberof ReviewListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface RevokeConsentResponseDto
 */
export interface RevokeConsentResponseDto {
    /**
     * 是否存在可撤回的同意
     * @type {boolean}
     * @memberof RevokeConsentResponseDto
     */
    ok: boolean;
    /**
     * 本次撤回的记录数
     * @type {number}
     * @memberof RevokeConsentResponseDto
     */
    revoked: number;
}
/**
 * 
 * @export
 * @interface RoleAssignmentResponseDto
 */
export interface RoleAssignmentResponseDto {
    /**
     * 被指派的用户 ID
     * @type {string}
     * @memberof RoleAssignmentResponseDto
     */
    userId: string;
    /**
     * 角色（撤销后为 null）
     * @type {string}
     * @memberof RoleAssignmentResponseDto
     */
    role: string | null;
}
/**
 * 
 * @export
 * @interface RolePolicyDto
 */
export interface RolePolicyDto {
    /**
     * 角色
     * @type {string}
     * @memberof RolePolicyDto
     */
    role: RolePolicyDtoRoleEnum;
    /**
     * 权限位（resource:action）
     * @type {Array<string>}
     * @memberof RolePolicyDto
     */
    permissions: Array<string>;
}


/**
 * @export
 */
export const RolePolicyDtoRoleEnum = {
    PlatformOps: 'platform_ops',
    PlatformCs: 'platform_cs',
    PlatformFinance: 'platform_finance',
    ContentEditor: 'content_editor',
    ComplianceReviewer: 'compliance_reviewer',
    Supplier: 'supplier',
    SystemAdmin: 'system_admin'
} as const;
export type RolePolicyDtoRoleEnum = typeof RolePolicyDtoRoleEnum[keyof typeof RolePolicyDtoRoleEnum];

/**
 * 
 * @export
 * @interface RolesResponseDto
 */
export interface RolesResponseDto {
    /**
     * 
     * @type {Array<RolePolicyDto>}
     * @memberof RolesResponseDto
     */
    items: Array<RolePolicyDto>;
}
/**
 * 
 * @export
 * @interface ScaleOptionDto
 */
export interface ScaleOptionDto {
    /**
     * 选项分值（1-5）
     * @type {number}
     * @memberof ScaleOptionDto
     */
    value: number;
    /**
     * 选项文案
     * @type {string}
     * @memberof ScaleOptionDto
     */
    label: string;
}
/**
 * 
 * @export
 * @interface ScaleQuestionDto
 */
export interface ScaleQuestionDto {
    /**
     * 题目顺序（1..N，锁定不可重排）
     * @type {number}
     * @memberof ScaleQuestionDto
     */
    seq: number;
    /**
     * 体质维度
     * @type {string}
     * @memberof ScaleQuestionDto
     */
    dimension: ScaleQuestionDtoDimensionEnum;
    /**
     * 是否反向计分
     * @type {boolean}
     * @memberof ScaleQuestionDto
     */
    reverse: boolean;
    /**
     * 题干
     * @type {string}
     * @memberof ScaleQuestionDto
     */
    stem: string;
    /**
     * 
     * @type {Array<ScaleOptionDto>}
     * @memberof ScaleQuestionDto
     */
    options: Array<ScaleOptionDto>;
}


/**
 * @export
 */
export const ScaleQuestionDtoDimensionEnum = {
    Pinghe: 'pinghe',
    Qixu: 'qixu',
    Yangxu: 'yangxu',
    Yinxu: 'yinxu',
    Tanshi: 'tanshi',
    Shire: 'shire',
    Xueyu: 'xueyu',
    Qiyu: 'qiyu',
    Tebing: 'tebing'
} as const;
export type ScaleQuestionDtoDimensionEnum = typeof ScaleQuestionDtoDimensionEnum[keyof typeof ScaleQuestionDtoDimensionEnum];

/**
 * 
 * @export
 * @interface ScaleVersionDetailDto
 */
export interface ScaleVersionDetailDto {
    /**
     * 量表标识
     * @type {string}
     * @memberof ScaleVersionDetailDto
     */
    code: string;
    /**
     * 版本号（内容变更必须递增）
     * @type {string}
     * @memberof ScaleVersionDetailDto
     */
    version: string;
    /**
     * 版本状态
     * @type {string}
     * @memberof ScaleVersionDetailDto
     */
    status: ScaleVersionDetailDtoStatusEnum;
    /**
     * 是否为占位题库（真题到位后置 false）
     * @type {boolean}
     * @memberof ScaleVersionDetailDto
     */
    placeholder: boolean;
    /**
     * 内容指纹（题干/选项/维度/反向/顺序的 sha256）
     * @type {string}
     * @memberof ScaleVersionDetailDto
     */
    checksum: string;
    /**
     * 题目数量
     * @type {number}
     * @memberof ScaleVersionDetailDto
     */
    questionCount: number;
    /**
     * 备注（说明占位/真题状态）
     * @type {string}
     * @memberof ScaleVersionDetailDto
     */
    note: string | null;
    /**
     * 发布时间（ISO8601，未发布为 null）
     * @type {string}
     * @memberof ScaleVersionDetailDto
     */
    publishedAt: string | null;
    /**
     * 
     * @type {Array<ScaleQuestionDto>}
     * @memberof ScaleVersionDetailDto
     */
    questions: Array<ScaleQuestionDto>;
}


/**
 * @export
 */
export const ScaleVersionDetailDtoStatusEnum = {
    Draft: 'draft',
    Published: 'published'
} as const;
export type ScaleVersionDetailDtoStatusEnum = typeof ScaleVersionDetailDtoStatusEnum[keyof typeof ScaleVersionDetailDtoStatusEnum];

/**
 * 
 * @export
 * @interface ScaleVersionDto
 */
export interface ScaleVersionDto {
    /**
     * 量表标识
     * @type {string}
     * @memberof ScaleVersionDto
     */
    code: string;
    /**
     * 版本号（内容变更必须递增）
     * @type {string}
     * @memberof ScaleVersionDto
     */
    version: string;
    /**
     * 版本状态
     * @type {string}
     * @memberof ScaleVersionDto
     */
    status: ScaleVersionDtoStatusEnum;
    /**
     * 是否为占位题库（真题到位后置 false）
     * @type {boolean}
     * @memberof ScaleVersionDto
     */
    placeholder: boolean;
    /**
     * 内容指纹（题干/选项/维度/反向/顺序的 sha256）
     * @type {string}
     * @memberof ScaleVersionDto
     */
    checksum: string;
    /**
     * 题目数量
     * @type {number}
     * @memberof ScaleVersionDto
     */
    questionCount: number;
    /**
     * 备注（说明占位/真题状态）
     * @type {string}
     * @memberof ScaleVersionDto
     */
    note: string | null;
    /**
     * 发布时间（ISO8601，未发布为 null）
     * @type {string}
     * @memberof ScaleVersionDto
     */
    publishedAt: string | null;
}


/**
 * @export
 */
export const ScaleVersionDtoStatusEnum = {
    Draft: 'draft',
    Published: 'published'
} as const;
export type ScaleVersionDtoStatusEnum = typeof ScaleVersionDtoStatusEnum[keyof typeof ScaleVersionDtoStatusEnum];

/**
 * 
 * @export
 * @interface ScaleVersionListDto
 */
export interface ScaleVersionListDto {
    /**
     * 
     * @type {Array<ScaleVersionDto>}
     * @memberof ScaleVersionListDto
     */
    items: Array<ScaleVersionDto>;
}
/**
 * 
 * @export
 * @interface SendSmsResponseDto
 */
export interface SendSmsResponseDto {
    /**
     * 是否受理成功
     * @type {boolean}
     * @memberof SendSmsResponseDto
     */
    ok: boolean;
}
/**
 * 
 * @export
 * @interface SettlementDto
 */
export interface SettlementDto {
    /**
     * 
     * @type {string}
     * @memberof SettlementDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof SettlementDto
     */
    statementNo: string;
    /**
     * 
     * @type {string}
     * @memberof SettlementDto
     */
    supplierId: string;
    /**
     * 
     * @type {string}
     * @memberof SettlementDto
     */
    periodStart: string;
    /**
     * 
     * @type {string}
     * @memberof SettlementDto
     */
    periodEnd: string;
    /**
     * 结算金额（分），服务端按完成供货单汇总
     * @type {number}
     * @memberof SettlementDto
     */
    amountCents: number;
    /**
     * 
     * @type {number}
     * @memberof SettlementDto
     */
    deductionCents: number;
    /**
     * 
     * @type {object}
     * @memberof SettlementDto
     */
    invoiceNo?: object;
    /**
     * 
     * @type {string}
     * @memberof SettlementDto
     */
    status: SettlementDtoStatusEnum;
    /**
     * 
     * @type {string}
     * @memberof SettlementDto
     */
    createdAt: string;
}


/**
 * @export
 */
export const SettlementDtoStatusEnum = {
    Confirmed: 'confirmed',
    Paid: 'paid'
} as const;
export type SettlementDtoStatusEnum = typeof SettlementDtoStatusEnum[keyof typeof SettlementDtoStatusEnum];

/**
 * 
 * @export
 * @interface SettlementListDto
 */
export interface SettlementListDto {
    /**
     * 
     * @type {Array<SettlementDto>}
     * @memberof SettlementListDto
     */
    items: Array<SettlementDto>;
    /**
     * 
     * @type {number}
     * @memberof SettlementListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface ShipmentDto
 */
export interface ShipmentDto {
    /**
     * 
     * @type {string}
     * @memberof ShipmentDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof ShipmentDto
     */
    shipmentNo: string;
    /**
     * 
     * @type {string}
     * @memberof ShipmentDto
     */
    orderId: string;
    /**
     * 承运商编码（如 SF）
     * @type {string}
     * @memberof ShipmentDto
     */
    carrier: string;
    /**
     * 
     * @type {object}
     * @memberof ShipmentDto
     */
    carrierName?: object;
    /**
     * 
     * @type {string}
     * @memberof ShipmentDto
     */
    trackingNo: string;
    /**
     * 
     * @type {string}
     * @memberof ShipmentDto
     */
    status: ShipmentDtoStatusEnum;
    /**
     * 
     * @type {string}
     * @memberof ShipmentDto
     */
    shippedAt: string;
    /**
     * 
     * @type {object}
     * @memberof ShipmentDto
     */
    deliveredAt?: object;
}


/**
 * @export
 */
export const ShipmentDtoStatusEnum = {
    Shipped: 'shipped',
    InTransit: 'in_transit',
    Delivered: 'delivered',
    Returned: 'returned'
} as const;
export type ShipmentDtoStatusEnum = typeof ShipmentDtoStatusEnum[keyof typeof ShipmentDtoStatusEnum];

/**
 * 
 * @export
 * @interface ShipmentListDto
 */
export interface ShipmentListDto {
    /**
     * 
     * @type {Array<ShipmentDto>}
     * @memberof ShipmentListDto
     */
    items: Array<ShipmentDto>;
    /**
     * 
     * @type {number}
     * @memberof ShipmentListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface SkuDto
 */
export interface SkuDto {
    /**
     * 
     * @type {string}
     * @memberof SkuDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof SkuDto
     */
    spec: string;
    /**
     * 
     * @type {number}
     * @memberof SkuDto
     */
    priceCents: number;
    /**
     * 
     * @type {object}
     * @memberof SkuDto
     */
    costCents?: object;
    /**
     * 
     * @type {number}
     * @memberof SkuDto
     */
    stock: number;
    /**
     * 
     * @type {string}
     * @memberof SkuDto
     */
    status: SkuDtoStatusEnum;
}


/**
 * @export
 */
export const SkuDtoStatusEnum = {
    Enabled: 'enabled',
    Disabled: 'disabled'
} as const;
export type SkuDtoStatusEnum = typeof SkuDtoStatusEnum[keyof typeof SkuDtoStatusEnum];

/**
 * 
 * @export
 * @interface SmsLoginResponseDto
 */
export interface SmsLoginResponseDto {
    /**
     * 访问令牌（Bearer）
     * @type {string}
     * @memberof SmsLoginResponseDto
     */
    accessToken: string;
    /**
     * 刷新令牌（仅存哈希；设备绑定）
     * @type {string}
     * @memberof SmsLoginResponseDto
     */
    refreshToken: string;
    /**
     * access token 有效期（秒）
     * @type {number}
     * @memberof SmsLoginResponseDto
     */
    expiresIn: number;
    /**
     * 内部用户 ID（user_id，非手机号）
     * @type {string}
     * @memberof SmsLoginResponseDto
     */
    userId: string;
}
/**
 * 
 * @export
 * @interface StatusClassesDtoClass
 */
export interface StatusClassesDtoClass {
    /**
     * 2xx 请求数
     * @type {number}
     * @memberof StatusClassesDtoClass
     */
    success: number;
    /**
     * 3xx 请求数
     * @type {number}
     * @memberof StatusClassesDtoClass
     */
    redirect: number;
    /**
     * 4xx 请求数
     * @type {number}
     * @memberof StatusClassesDtoClass
     */
    clientError: number;
    /**
     * 5xx 请求数
     * @type {number}
     * @memberof StatusClassesDtoClass
     */
    serverError: number;
}
/**
 * 
 * @export
 * @interface StorefrontCategoryDto
 */
export interface StorefrontCategoryDto {
    /**
     * 
     * @type {string}
     * @memberof StorefrontCategoryDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof StorefrontCategoryDto
     */
    name: string;
    /**
     * 
     * @type {object}
     * @memberof StorefrontCategoryDto
     */
    parentId?: object;
}
/**
 * 
 * @export
 * @interface StorefrontCategoryListDto
 */
export interface StorefrontCategoryListDto {
    /**
     * 
     * @type {Array<StorefrontCategoryDto>}
     * @memberof StorefrontCategoryListDto
     */
    items: Array<StorefrontCategoryDto>;
}
/**
 * 
 * @export
 * @interface StorefrontImageDto
 */
export interface StorefrontImageDto {
    /**
     * 私有桶签名 URL（24h）
     * @type {string}
     * @memberof StorefrontImageDto
     */
    url: string;
}
/**
 * 
 * @export
 * @interface StorefrontProductDto
 */
export interface StorefrontProductDto {
    /**
     * 
     * @type {string}
     * @memberof StorefrontProductDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof StorefrontProductDto
     */
    title: string;
    /**
     * 
     * @type {object}
     * @memberof StorefrontProductDto
     */
    sellingPoint?: object;
    /**
     * 
     * @type {string}
     * @memberof StorefrontProductDto
     */
    detail: string;
    /**
     * 
     * @type {{ [key: string]: string; }}
     * @memberof StorefrontProductDto
     */
    attributes: { [key: string]: string; };
    /**
     * 
     * @type {Array<StorefrontImageDto>}
     * @memberof StorefrontProductDto
     */
    images: Array<StorefrontImageDto>;
    /**
     * 
     * @type {Array<StorefrontSkuDto>}
     * @memberof StorefrontProductDto
     */
    skus: Array<StorefrontSkuDto>;
    /**
     * 
     * @type {Array<StorefrontTagDto>}
     * @memberof StorefrontProductDto
     */
    tags: Array<StorefrontTagDto>;
    /**
     * 
     * @type {object}
     * @memberof StorefrontProductDto
     */
    categoryId?: object;
    /**
     * 
     * @type {object}
     * @memberof StorefrontProductDto
     */
    categoryName?: object;
}
/**
 * 
 * @export
 * @interface StorefrontProductListDto
 */
export interface StorefrontProductListDto {
    /**
     * 
     * @type {Array<StorefrontProductListItemDto>}
     * @memberof StorefrontProductListDto
     */
    items: Array<StorefrontProductListItemDto>;
    /**
     * 
     * @type {number}
     * @memberof StorefrontProductListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface StorefrontProductListItemDto
 */
export interface StorefrontProductListItemDto {
    /**
     * 
     * @type {string}
     * @memberof StorefrontProductListItemDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof StorefrontProductListItemDto
     */
    title: string;
    /**
     * 
     * @type {object}
     * @memberof StorefrontProductListItemDto
     */
    sellingPoint?: object;
    /**
     * 可售 SKU 最低价（分）
     * @type {number}
     * @memberof StorefrontProductListItemDto
     */
    minPriceCents: number;
    /**
     * 可售 SKU 最高价（分）
     * @type {number}
     * @memberof StorefrontProductListItemDto
     */
    maxPriceCents: number;
    /**
     * 主图签名 URL（无图为 null）
     * @type {object}
     * @memberof StorefrontProductListItemDto
     */
    imageUrl?: object;
    /**
     * 
     * @type {Array<StorefrontTagDto>}
     * @memberof StorefrontProductListItemDto
     */
    tags: Array<StorefrontTagDto>;
    /**
     * 
     * @type {object}
     * @memberof StorefrontProductListItemDto
     */
    categoryId?: object;
    /**
     * 
     * @type {object}
     * @memberof StorefrontProductListItemDto
     */
    categoryName?: object;
}
/**
 * 
 * @export
 * @interface StorefrontSkuDto
 */
export interface StorefrontSkuDto {
    /**
     * 
     * @type {string}
     * @memberof StorefrontSkuDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof StorefrontSkuDto
     */
    spec: string;
    /**
     * 售价（分）
     * @type {number}
     * @memberof StorefrontSkuDto
     */
    priceCents: number;
    /**
     * 
     * @type {number}
     * @memberof StorefrontSkuDto
     */
    stock: number;
}
/**
 * 
 * @export
 * @interface StorefrontTagDto
 */
export interface StorefrontTagDto {
    /**
     * 
     * @type {string}
     * @memberof StorefrontTagDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof StorefrontTagDto
     */
    name: string;
    /**
     * 
     * @type {string}
     * @memberof StorefrontTagDto
     */
    type: StorefrontTagDtoTypeEnum;
}


/**
 * @export
 */
export const StorefrontTagDtoTypeEnum = {
    Category: 'category',
    Ingredient: 'ingredient',
    Spec: 'spec',
    Process: 'process',
    Taste: 'taste',
    Scene: 'scene',
    Age: 'age'
} as const;
export type StorefrontTagDtoTypeEnum = typeof StorefrontTagDtoTypeEnum[keyof typeof StorefrontTagDtoTypeEnum];

/**
 * 
 * @export
 * @interface StorefrontTagListDto
 */
export interface StorefrontTagListDto {
    /**
     * 
     * @type {Array<StorefrontTagDto>}
     * @memberof StorefrontTagListDto
     */
    items: Array<StorefrontTagDto>;
}
/**
 * 
 * @export
 * @interface SupplierDto
 */
export interface SupplierDto {
    /**
     * 
     * @type {string}
     * @memberof SupplierDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof SupplierDto
     */
    supplierNo: string;
    /**
     * 
     * @type {string}
     * @memberof SupplierDto
     */
    name: string;
    /**
     * 
     * @type {object}
     * @memberof SupplierDto
     */
    contactName?: object;
    /**
     * 
     * @type {object}
     * @memberof SupplierDto
     */
    contactPhone?: object;
    /**
     * 
     * @type {string}
     * @memberof SupplierDto
     */
    status: SupplierDtoStatusEnum;
}


/**
 * @export
 */
export const SupplierDtoStatusEnum = {
    Active: 'active',
    Disabled: 'disabled'
} as const;
export type SupplierDtoStatusEnum = typeof SupplierDtoStatusEnum[keyof typeof SupplierDtoStatusEnum];

/**
 * 
 * @export
 * @interface SupplyOrderDto
 */
export interface SupplyOrderDto {
    /**
     * 
     * @type {string}
     * @memberof SupplyOrderDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof SupplyOrderDto
     */
    supplyOrderNo: string;
    /**
     * 
     * @type {string}
     * @memberof SupplyOrderDto
     */
    supplierId: string;
    /**
     * 
     * @type {string}
     * @memberof SupplyOrderDto
     */
    supplyProductId: string;
    /**
     * 
     * @type {string}
     * @memberof SupplyOrderDto
     */
    productId: string;
    /**
     * 
     * @type {string}
     * @memberof SupplyOrderDto
     */
    productTitle: string;
    /**
     * 
     * @type {number}
     * @memberof SupplyOrderDto
     */
    quantity: number;
    /**
     * 
     * @type {number}
     * @memberof SupplyOrderDto
     */
    supplyPriceCents: number;
    /**
     * 采购金额（分），服务端按供货价快照 × 数量计算
     * @type {number}
     * @memberof SupplyOrderDto
     */
    amountCents: number;
    /**
     * 
     * @type {string}
     * @memberof SupplyOrderDto
     */
    status: SupplyOrderDtoStatusEnum;
    /**
     * 
     * @type {object}
     * @memberof SupplyOrderDto
     */
    carrier?: object;
    /**
     * 
     * @type {object}
     * @memberof SupplyOrderDto
     */
    trackingNo?: object;
    /**
     * 
     * @type {string}
     * @memberof SupplyOrderDto
     */
    createdAt: string;
    /**
     * 
     * @type {object}
     * @memberof SupplyOrderDto
     */
    shippedAt?: object;
    /**
     * 
     * @type {object}
     * @memberof SupplyOrderDto
     */
    completedAt?: object;
}


/**
 * @export
 */
export const SupplyOrderDtoStatusEnum = {
    Created: 'created',
    Shipped: 'shipped',
    Completed: 'completed',
    Cancelled: 'cancelled'
} as const;
export type SupplyOrderDtoStatusEnum = typeof SupplyOrderDtoStatusEnum[keyof typeof SupplyOrderDtoStatusEnum];

/**
 * 
 * @export
 * @interface SupplyOrderListDto
 */
export interface SupplyOrderListDto {
    /**
     * 
     * @type {Array<SupplyOrderDto>}
     * @memberof SupplyOrderListDto
     */
    items: Array<SupplyOrderDto>;
    /**
     * 
     * @type {number}
     * @memberof SupplyOrderListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface SupplyProductDto
 */
export interface SupplyProductDto {
    /**
     * 
     * @type {string}
     * @memberof SupplyProductDto
     */
    id: string;
    /**
     * 
     * @type {string}
     * @memberof SupplyProductDto
     */
    supplierId: string;
    /**
     * 
     * @type {string}
     * @memberof SupplyProductDto
     */
    productId: string;
    /**
     * 供货价（分），不对外展示
     * @type {number}
     * @memberof SupplyProductDto
     */
    supplyPriceCents: number;
    /**
     * 
     * @type {number}
     * @memberof SupplyProductDto
     */
    availableStock: number;
    /**
     * 
     * @type {string}
     * @memberof SupplyProductDto
     */
    status: SupplyProductDtoStatusEnum;
    /**
     * 
     * @type {object}
     * @memberof SupplyProductDto
     */
    rejectReason?: object;
    /**
     * 
     * @type {Array<string>}
     * @memberof SupplyProductDto
     */
    qualificationKeys: Array<string>;
    /**
     * 
     * @type {string}
     * @memberof SupplyProductDto
     */
    createdAt: string;
}


/**
 * @export
 */
export const SupplyProductDtoStatusEnum = {
    Draft: 'draft',
    Submitted: 'submitted',
    Approved: 'approved',
    Rejected: 'rejected'
} as const;
export type SupplyProductDtoStatusEnum = typeof SupplyProductDtoStatusEnum[keyof typeof SupplyProductDtoStatusEnum];

/**
 * 
 * @export
 * @interface SupplyProductListDto
 */
export interface SupplyProductListDto {
    /**
     * 
     * @type {Array<SupplyProductDto>}
     * @memberof SupplyProductListDto
     */
    items: Array<SupplyProductDto>;
    /**
     * 
     * @type {number}
     * @memberof SupplyProductListDto
     */
    total: number;
}
/**
 * 
 * @export
 * @interface TokenPairDto
 */
export interface TokenPairDto {
    /**
     * 访问令牌（Bearer）
     * @type {string}
     * @memberof TokenPairDto
     */
    accessToken: string;
    /**
     * 刷新令牌（仅存哈希；设备绑定）
     * @type {string}
     * @memberof TokenPairDto
     */
    refreshToken: string;
    /**
     * access token 有效期（秒）
     * @type {number}
     * @memberof TokenPairDto
     */
    expiresIn: number;
}
/**
 * 
 * @export
 * @interface TopPathDtoClass
 */
export interface TopPathDtoClass {
    /**
     * METHOD 路径
     * @type {string}
     * @memberof TopPathDtoClass
     */
    path: string;
    /**
     * 请求数
     * @type {number}
     * @memberof TopPathDtoClass
     */
    count: number;
}
