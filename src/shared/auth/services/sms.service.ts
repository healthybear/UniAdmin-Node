/**
 * 短信验证码服务
 *
 * 提供短信验证码的发送、验证和管理功能
 * 支持多种短信服务商（阿里云、腾讯云、Mock）
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import config from '../../../config';
import { redisManager } from '../../redis';
import { logger } from '../../utils/logger';
import { BusinessError } from '../../errors/BusinessError';
import { ERROR_CODES } from '../../constants/errorCodes';
import { SmsCodeData, SmsSendResult } from '../types/sms.types';

/**
 * 短信服务类
 *
 * 管理短信验证码的完整生命周期：
 * - 生成和发送验证码
 * - 验证码校验和尝试次数限制
 * - 发送频率控制（60秒冷却时间）
 * - 验证码有效期管理（5分钟）
 */
class SmsService {
  /** 验证码长度 */
  private readonly codeLength: number = 6;
  /** 验证码有效期（秒） */
  private readonly codeExpiresIn: number = 300; // 5 minutes
  /** 最大验证尝试次数 */
  private readonly maxAttempts: number = 5;
  /** 发送间隔（秒） */
  private readonly sendInterval: number = 60; // 60 seconds

  /**
   * 发送验证码
   * 生成并发送短信验证码，包含频率限制检查
   *
   * 开发/测试环境：直接返回成功，验证码为当前日期（格式：YYMMDD，如 260517）
   * 生产环境：正常发送短信验证码
   *
   * @param phone - 手机号
   * @throws {BusinessError} SMS_SEND_TOO_FREQUENT - 发送过于频繁
   * @throws {BusinessError} SMS_SEND_FAILED - 短信发送失败
   */
  async sendVerificationCode(phone: string): Promise<void> {
    // 开发/测试环境：跳过频率限制和实际发送
    if (this.isDevEnvironment()) {
      const dateCode = this.getDateCode();
      logger.info(`[DEV MODE] 验证码已生成，手机号: ${this.maskPhone(phone)}, 验证码: ${dateCode} (当前日期)`);
      return;
    }

    // 生产环境：正常流程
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
   * 校验用户输入的验证码是否正确，包含尝试次数限制
   *
   * 开发/测试环境：验证码为当前日期（格式：YYMMDD，如 260517）
   * 生产环境：验证 Redis 中存储的验证码
   *
   * @param phone - 手机号
   * @param code - 验证码
   * @throws {BusinessError} SMS_CODE_EXPIRED - 验证码已过期或不存在
   * @throws {BusinessError} SMS_CODE_MAX_ATTEMPTS - 尝试次数过多
   * @throws {BusinessError} SMS_CODE_INVALID - 验证码错误
   */
  async verifyCode(phone: string, code: string): Promise<void> {
    // 开发/测试环境：验证日期格式验证码
    if (this.isDevEnvironment()) {
      const dateCode = this.getDateCode();
      if (code === dateCode) {
        logger.info(`[DEV MODE] 验证码验证成功，手机号: ${this.maskPhone(phone)}, 验证码: ${code}`);
        return;
      } else {
        throw new BusinessError({
          code: ERROR_CODES.SMS_CODE_INVALID,
          message: `验证码错误，开发环境请使用当前日期作为验证码（格式：YYMMDD，今天是 ${dateCode}）`,
        });
      }
    }

    // 生产环境：正常验证流程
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
   * 根据发送间隔限制判断是否允许发送新的验证码
   *
   * @param phone - 手机号
   * @returns 是否可以发送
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
   * 计算距离下次可发送还需等待的秒数
   *
   * @param phone - 手机号
   * @returns 剩余冷却时间（秒）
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
   * 生成指定长度的随机数字验证码
   *
   * @returns 验证码字符串
   */
  private generateCode(): string {
    const min = Math.pow(10, this.codeLength - 1);
    const max = Math.pow(10, this.codeLength) - 1;
    return Math.floor(Math.random() * (max - min + 1) + min).toString();
  }

  /**
   * 存储验证码到 Redis
   * 将验证码及其元数据存储到 Redis，设置过期时间
   *
   * @param phone - 手机号
   * @param code - 验证码
   * @throws {Error} Redis 存储失败时抛出异常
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
   * 从 Redis 中获取验证码及其元数据
   *
   * @param phone - 手机号
   * @returns 验证码数据，不存在返回 null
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
   * 从 Redis 中删除验证码数据
   *
   * @param phone - 手机号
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
   * 验证失败时增加尝试计数，并更新 Redis 中的数据
   *
   * @param phone - 手机号
   * @param codeData - 当前验证码数据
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
   * 根据配置的短信服务商调用相应的发送方法
   *
   * @param phone - 手机号
   * @param code - 验证码
   * @returns 发送结果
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
   * 模拟短信发送，用于开发和测试环境
   *
   * @param phone - 手机号
   * @param code - 验证码
   * @returns 发送结果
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
   * 通过阿里云短信服务发送验证码（待实现）
   *
   * @param phone - 手机号
   * @param code - 验证码
   * @returns 发送结果
   */
  private async sendAliyunSms(phone: string, code: string): Promise<SmsSendResult> {
    // TODO: 实现阿里云短信发送
    logger.warn('Aliyun SMS not implemented, using mock instead');
    return this.sendMockSms(phone, code);
  }

  /**
   * 腾讯云短信发送
   * 通过腾讯云短信服务发送验证码（待实现）
   *
   * @param phone - 手机号
   * @param code - 验证码
   * @returns 发送结果
   */
  private async sendTencentSms(phone: string, code: string): Promise<SmsSendResult> {
    // TODO: 实现腾讯云短信发送
    logger.warn('Tencent SMS not implemented, using mock instead');
    return this.sendMockSms(phone, code);
  }

  /**
   * 生成 SMS Code Redis Key
   * 构造 Redis 中存储验证码的键名
   *
   * @param phone - 手机号
   * @returns Redis 键名，格式为 "sms:code:phone"
   */
  private getSmsCodeKey(phone: string): string {
    return `sms:code:${phone}`;
  }

  /**
   * 手机号脱敏
   * 将手机号中间4位替换为星号，保护隐私
   *
   * @param phone - 手机号
   * @returns 脱敏后的手机号，格式为 "138****5678"
   */
  private maskPhone(phone: string): string {
    if (phone.length !== 11) {
      return phone;
    }
    return `${phone.slice(0, 3)}****${phone.slice(7)}`;
  }

  /**
   * 判断是否为开发/测试环境
   *
   * @returns 是否为开发/测试环境
   */
  private isDevEnvironment(): boolean {
    const env = config.server.env;
    return env === 'development' || env === 'test';
  }

  /**
   * 获取当前日期验证码
   * 格式：YYMMDD（如 2026-05-17 -> 260517）
   *
   * @returns 日期格式的验证码
   */
  private getDateCode(): string {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2); // 取年份后两位
    const month = (now.getMonth() + 1).toString().padStart(2, '0'); // 月份补零
    const day = now.getDate().toString().padStart(2, '0'); // 日期补零
    return `${year}${month}${day}`;
  }
}

export const smsService = new SmsService();
export default smsService;
