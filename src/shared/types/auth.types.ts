import { z } from 'zod';

/**
 * 全局角色枚举
 */
export enum GlobalRole {
  USER = 'user',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

/**
 * 账号状态枚举
 */
export enum AccountStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  BANNED = 'banned',
}

/**
 * 登录方式枚举
 */
export enum LoginMethod {
  PHONE = 'phone',
  WECHAT = 'wechat',
  PASSWORD = 'password',
}

/**
 * 设备类型枚举
 */
export enum DeviceType {
  IOS = 'ios',
  ANDROID = 'android',
  WEB = 'web',
  MINIPROGRAM = 'miniprogram',
}

/**
 * 设备信息接口
 */
export interface IDevice {
  deviceId: string;
  deviceType: 'ios' | 'android' | 'web' | 'miniprogram';
  deviceName?: string;
  lastLoginAt: Date;
  lastLoginIp?: string;
}

/**
 * 项目角色接口
 */
export interface IProjectRole {
  [projectName: string]: string; // projectName -> role
}

/**
 * 微信信息接口
 */
export interface IWechatInfo {
  openid: string;
  unionid?: string;
  nickname?: string;
  avatarUrl?: string;
}

// ============ Zod 验证 Schemas ============

/**
 * 手机号登录/注册
 */
export const phoneLoginSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, 'Invalid phone number'),
  code: z.string().length(6, 'Verification code must be 6 digits'),
  deviceId: z.string().min(1, 'Device ID is required'),
  deviceType: z.enum(['ios', 'android', 'web', 'miniprogram']),
  deviceName: z.string().optional(),
});

/**
 * 微信小程序登录
 */
export const wechatLoginSchema = z.object({
  code: z.string().min(1, 'WeChat code is required'),
  deviceId: z.string().min(1, 'Device ID is required'),
  deviceType: z.enum(['ios', 'android', 'web', 'miniprogram']),
  deviceName: z.string().optional(),
});

/**
 * 密码登录
 */
export const passwordLoginSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, 'Invalid phone number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  deviceId: z.string().min(1, 'Device ID is required'),
  deviceType: z.enum(['ios', 'android', 'web', 'miniprogram']),
  deviceName: z.string().optional(),
});

/**
 * 发送验证码
 */
export const sendSmsCodeSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, 'Invalid phone number'),
});

/**
 * 刷新 Token
 */
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

/**
 * 设置密码
 */
export const setPasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Confirm password must be at least 6 characters'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

/**
 * 修改密码
 */
export const changePasswordSchema = z.object({
  oldPassword: z.string().min(6, 'Old password must be at least 6 characters'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Confirm password must be at least 6 characters'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

// ============ TypeScript 类型推导 ============

export type PhoneLoginInput = z.infer<typeof phoneLoginSchema>;
export type WechatLoginInput = z.infer<typeof wechatLoginSchema>;
export type PasswordLoginInput = z.infer<typeof passwordLoginSchema>;
export type SendSmsCodeInput = z.infer<typeof sendSmsCodeSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/**
 * Token 载荷接口
 */
export interface ITokenPayload {
  userId: string;
  projectName?: string;
  role?: string;
}

/**
 * 登录响应接口
 */
export interface ILoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    phone?: string;
    nickname?: string;
    avatarUrl?: string;
    globalRole: GlobalRole;
    projectRoles: IProjectRole;
    status: AccountStatus;
  };
}
