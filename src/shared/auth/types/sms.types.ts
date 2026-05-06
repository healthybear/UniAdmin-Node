/**
 * 短信服务相关类型定义
 *
 * 定义短信验证码服务的数据结构和接口
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

/**
 * 短信验证码数据
 * 存储在 Redis 中的验证码信息
 */
export interface SmsCodeData {
  code: string;
  phone: string;
  createdAt: number;
  attempts: number;
}

/**
 * 短信发送结果
 */
export interface SmsSendResult {
  success: boolean;
  message?: string;
  requestId?: string;
}

/**
 * 短信服务接口
 */
export interface ISmsService {
  sendVerificationCode(phone: string): Promise<SmsSendResult>;
  verifyCode(phone: string, code: string): Promise<boolean>;
  canSendCode(phone: string): Promise<boolean>;
}
