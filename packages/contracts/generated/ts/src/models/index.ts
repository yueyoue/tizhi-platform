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
     * 内部用户 ID（user_id，非手机号）
     * @type {string}
     * @memberof SmsLoginResponseDto
     */
    userId: string;
}
