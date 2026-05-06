/**
 * 认证相关 DTO 类型定义
 *
 * 定义认证接口的请求和响应数据传输对象
 * 使用 Zod 进行运行时类型验证
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { z } from 'zod';

/**
 * 手机号登录请求
 * 使用手机号和验证码进行登录
 */
export const phoneLoginSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  code: z.string().length(6, '验证码必须是6位数字'),
  projectName: z.string().min(1, '项目名称不能为空'),
});

export type PhoneLoginDto = z.infer<typeof phoneLoginSchema>;

/**
 * 微信登录请求
 */
export const wechatLoginSchema = z.object({
  code: z.string().min(1, '微信授权码不能为空'),
  projectName: z.string().min(1, '项目名称不能为空'),
});

export type WechatLoginDto = z.infer<typeof wechatLoginSchema>;

/**
 * 发送验证码请求
 */
export const sendCodeSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  purpose: z.enum(['login', 'register', 'reset_password', 'bind_phone', 'unbind_phone', 'change_phone']),
});

export type SendCodeDto = z.infer<typeof sendCodeSchema>;

/**
 * 刷新token请求
 */
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'refreshToken不能为空'),
});

export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;

/**
 * 登录响应
 */
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    phone?: string;
    wechatOpenid?: string;
    role: string;
    projectName: string;
  };
}
