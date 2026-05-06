/**
 * 认证授权类型定义
 *
 * 定义认证授权相关的枚举、接口和 Zod 验证 Schema
 * 包括用户角色、账号状态、登录方式、设备信息等
 */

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
  /** 设备唯一标识 */
  deviceId: string;
  /** 设备类型 */
  deviceType: 'ios' | 'android' | 'web' | 'miniprogram';
  /** 设备名称 */
  deviceName?: string;
  /** 最后登录时间 */
  lastLoginAt: Date;
  /** 最后登录 IP */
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
  /** 微信 OpenID */
  openid: string;
  /** 微信 UnionID */
  unionid?: string;
  /** 微信昵称 */
  nickname?: string;
  /** 微信头像 URL */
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

/** 手机号登录输入类型 */
export type PhoneLoginInput = z.infer<typeof phoneLoginSchema>;
/** 微信登录输入类型 */
export type WechatLoginInput = z.infer<typeof wechatLoginSchema>;
/** 密码登录输入类型 */
export type PasswordLoginInput = z.infer<typeof passwordLoginSchema>;
/** 发送验证码输入类型 */
export type SendSmsCodeInput = z.infer<typeof sendSmsCodeSchema>;
/** 刷新 Token 输入类型 */
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
/** 设置密码输入类型 */
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;
/** 修改密码输入类型 */
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/**
 * Token 载荷接口
 */
export interface ITokenPayload {
  /** 用户 ID */
  userId: string;
  /** 项目名称 */
  projectName?: string;
  /** 角色 */
  role?: string;
}

/**
 * 登录响应接口
 */
export interface ILoginResponse {
  /** 访问令牌 */
  accessToken: string;
  /** 刷新令牌 */
  refreshToken: string;
  /** 过期时间（秒） */
  expiresIn: number;
  /** 用户信息 */
  user: {
    /** 用户 ID */
    id: string;
    /** 手机号 */
    phone?: string;
    /** 昵称 */
    nickname?: string;
    /** 头像 URL */
    avatarUrl?: string;
    /** 全局角色 */
    globalRole: GlobalRole;
    /** 项目角色映射 */
    projectRoles: IProjectRole;
    /** 账号状态 */
    status: AccountStatus;
  };
}
