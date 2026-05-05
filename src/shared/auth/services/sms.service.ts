import config from '../../../config';
import { redisManager } from '../../redis';
import { logger } from '../../utils/logger';
import { BusinessError } from '../../errors/BusinessError';
import { ERROR_CODES } from '../../constants/errorCodes';
import { SmsCodeData, SmsSendResult } from '../types/sms.types';

class SmsService {
  private readonly codeLength: number = 6;
  private readonly codeExpiresIn: number = 300; // 5 minutes
  private readonly maxAttempts: number = 5;
  private readonly sendInterval: number = 60; // 60 seconds

  /**
   * 发送验证码
   */
  async sendVerificationCode(phone: string): Promise<void> {
    // 检查发送频率限制
    const canSend = await this.canSendCode(phone);
    if (!canSend) {
      const ttl = await this.getSendCooldown(phone);
      throw new BusinessError({
        code: ERROR_CODES.SMS_SEND_TOO_FREQUENT,
        message: `发送过于频繁，请 ${ttl} 秒后再试`,
      });
    }

    // 生成验证码
    const code = this.generateCode();

    // 存储验证码到 Redis
    await this.storeCode(phone, code);

    // 发送短信
    const result = await this.sendSms(phone, code);

    if (!result.success) {
      throw new BusinessError({
        code: ERROR_CODES.SMS_SEND_FAILED,
        message: result.message || '短信发送失败',
      });
    }

    logger.info(`Verification code sent to ${this.maskPhone(phone)}`);
  }

  /**
   * 验证验证码
   */
  async verifyCode(phone: string, code: string): Promise<void> {
    const codeData = await this.getCode(phone);

    if (!codeData) {
      throw new BusinessError({
        code: ERROR_CODES.SMS_CODE_EXPIRED,
        message: '验证码已过期或不存在',
      });
    }

    // 检查尝试次数
    if (codeData.attempts >= this.maxAttempts) {
      await this.deleteCode(phone);
      throw new BusinessError({
        code: ERROR_CODES.SMS_CODE_MAX_ATTEMPTS,
        message: '验证码尝试次数过多，请重新获取',
      });
    }

    // 验证码错误
    if (codeData.code !== code) {
      await this.incrementAttempts(phone, codeData);
      throw new BusinessError({
        code: ERROR_CODES.SMS_CODE_INVALID,
        message: `验证码错误，还可尝试 ${this.maxAttempts - codeData.attempts - 1} 次`,
      });
    }

    // 验证成功，删除验证码
    await this.deleteCode(phone);
    logger.info(`Verification code verified for ${this.maskPhone(phone)}`);
  }

  /**
   * 检查是否可以发送验证码
   */
  async canSendCode(phone: string): Promise<boolean> {
    try {
      const redis = redisManager.getClient();
      const key = this.getSmsCodeKey(phone);
      const exists = await redis.exists(key);

      if (exists) {
        const ttl = await redis.ttl(key);
        const elapsed = this.codeExpiresIn - ttl;
        return elapsed >= this.sendInterval;
      }

      return true;
    } catch (error) {
      logger.error('Error checking send cooldown:', error);
      return false;
    }
  }

  /**
   * 获取发送冷却时间（秒）
   */
  async getSendCooldown(phone: string): Promise<number> {
    try {
      const redis = redisManager.getClient();
      const key = this.getSmsCodeKey(phone);
      const ttl = await redis.ttl(key);
      const elapsed = this.codeExpiresIn - ttl;
      const remaining = this.sendInterval - elapsed;
      return Math.max(0, remaining);
    } catch (error) {
      logger.error('Error getting send cooldown:', error);
      return 0;
    }
  }

  /**
   * 生成验证码
   */
  private generateCode(): string {
    const min = Math.pow(10, this.codeLength - 1);
    const max = Math.pow(10, this.codeLength) - 1;
    return Math.floor(Math.random() * (max - min + 1) + min).toString();
  }

  /**
   * 存储验证码到 Redis
   */
  private async storeCode(phone: string, code: string): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const key = this.getSmsCodeKey(phone);

      const codeData: SmsCodeData = {
        code,
        phone,
        createdAt: Date.now(),
        attempts: 0,
      };

      await redis.setex(key, this.codeExpiresIn, JSON.stringify(codeData));
    } catch (error) {
      logger.error('Error storing verification code:', error);
      throw error;
    }
  }

  /**
   * 获取验证码数据
   */
  private async getCode(phone: string): Promise<SmsCodeData | null> {
    try {
      const redis = redisManager.getClient();
      const key = this.getSmsCodeKey(phone);
      const data = await redis.get(key);

      if (!data) {
        return null;
      }

      return JSON.parse(data);
    } catch (error) {
      logger.error('Error getting verification code:', error);
      return null;
    }
  }

  /**
   * 删除验证码
   */
  private async deleteCode(phone: string): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const key = this.getSmsCodeKey(phone);
      await redis.del(key);
    } catch (error) {
      logger.error('Error deleting verification code:', error);
    }
  }

  /**
   * 增加尝试次数
   */
  private async incrementAttempts(phone: string, codeData: SmsCodeData): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const key = this.getSmsCodeKey(phone);
      codeData.attempts += 1;

      const ttl = await redis.ttl(key);
      await redis.setex(key, ttl, JSON.stringify(codeData));
    } catch (error) {
      logger.error('Error incrementing attempts:', error);
    }
  }

  /**
   * 发送短信（根据配置选择不同的服务商）
   */
  private async sendSms(phone: string, code: string): Promise<SmsSendResult> {
    const provider = config.sms.provider;

    switch (provider) {
      case 'mock':
        return this.sendMockSms(phone, code);
      case 'aliyun':
        return this.sendAliyunSms(phone, code);
      case 'tencent':
        return this.sendTencentSms(phone, code);
      default:
        return this.sendMockSms(phone, code);
    }
  }

  /**
   * Mock 短信发送（开发环境）
   */
  private async sendMockSms(phone: string, code: string): Promise<SmsSendResult> {
    logger.info(`[MOCK SMS] Phone: ${this.maskPhone(phone)}, Code: ${code}`);
    return {
      success: true,
      message: 'Mock SMS sent successfully',
      requestId: `mock-${Date.now()}`,
    };
  }

  /**
   * 阿里云短信发送
   */
  private async sendAliyunSms(phone: string, code: string): Promise<SmsSendResult> {
    // TODO: 实现阿里云短信发送
    logger.warn('Aliyun SMS not implemented, using mock instead');
    return this.sendMockSms(phone, code);
  }

  /**
   * 腾讯云短信发送
   */
  private async sendTencentSms(phone: string, code: string): Promise<SmsSendResult> {
    // TODO: 实现腾讯云短信发送
    logger.warn('Tencent SMS not implemented, using mock instead');
    return this.sendMockSms(phone, code);
  }

  /**
   * 生成 SMS Code Redis Key
   */
  private getSmsCodeKey(phone: string): string {
    return `sms:code:${phone}`;
  }

  /**
   * 手机号脱敏
   */
  private maskPhone(phone: string): string {
    if (phone.length !== 11) {
      return phone;
    }
    return `${phone.slice(0, 3)}****${phone.slice(7)}`;
  }
}

export const smsService = new SmsService();
export default smsService;
