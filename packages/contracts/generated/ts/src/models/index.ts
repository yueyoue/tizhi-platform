/* tslint:disable */
/* eslint-disable */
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
