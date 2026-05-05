/**
 * 短信验证码数据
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
