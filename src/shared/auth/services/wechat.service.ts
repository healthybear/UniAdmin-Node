/**
 * 微信小程序登录服务
 *
 * 提供微信小程序的登录认证功能
 * 通过微信 code2session 接口获取用户的 openid 和 session_key
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import axios from 'axios';
import config from '../../../config';
import { logger } from '../../utils/logger';
import { BusinessError } from '../../errors/BusinessError';
import { ERROR_CODES } from '../../constants/errorCodes';
import { WechatCode2SessionResponse, WechatLoginResult } from '../types/wechat.types';

/**
 * 微信服务类
 *
 * 封装微信小程序登录相关的 API 调用
 */
class WechatService {
  /** 微信 code2session 接口地址 */
  private readonly code2SessionUrl = 'https://api.weixin.qq.com/sns/jscode2session';

  /**
   * 微信小程序登录
   * 通过微信登录凭证 code 换取用户的 openid 和 session_key
   *
   * @param code - 微信登录凭证
   * @returns 微信登录结果，包含 openid、unionid 和 sessionKey
   * @throws {BusinessError} WECHAT_LOGIN_FAILED - 微信登录失败
   */
  async login(code: string): Promise<WechatLoginResult> {
    try {
      const response = await axios.get<WechatCode2SessionResponse>(this.code2SessionUrl, {
        params: {
          appid: config.wechat.appId,
          secret: config.wechat.appSecret,
          js_code: code,
          grant_type: 'authorization_code',
        },
        timeout: 10000,
      });

      const data = response.data;

      // 检查错误
      if (data.errcode) {
        logger.error('Wechat login error:', data);
        throw new BusinessError({
          code: ERROR_CODES.WECHAT_LOGIN_FAILED,
          message: this.getErrorMessage(data.errcode),
        });
      }

      // 检查必需字段
      if (!data.openid || !data.session_key) {
        throw new BusinessError({
          code: ERROR_CODES.WECHAT_LOGIN_FAILED,
          message: '微信登录失败：缺少必需字段',
        });
      }

      logger.info(`Wechat login success for openid: ${this.maskOpenid(data.openid)}`);

      return {
        openid: data.openid,
        unionid: data.unionid,
        sessionKey: data.session_key,
      };
    } catch (error) {
      if (error instanceof BusinessError) {
        throw error;
      }

      logger.error('Wechat login request failed:', error);
      throw new BusinessError({
        code: ERROR_CODES.WECHAT_LOGIN_FAILED,
        message: '微信登录请求失败',
      });
    }
  }

  /**
   * 获取微信错误信息
   * 将微信 API 返回的错误码转换为用户友好的错误消息
   *
   * @param errcode - 微信 API 错误码
   * @returns 错误消息
   */
  private getErrorMessage(errcode: number): string {
    const errorMessages: Record<number, string> = {
      40029: '无效的 code',
      45011: '访问频率过快，请稍后再试',
      40163: 'code 已被使用',
      [-1]: '系统繁忙，请稍后再试',
    };

    return errorMessages[errcode] || `微信登录失败 (错误码: ${errcode})`;
  }

  /**
   * openid 脱敏
   * 将 openid 中间部分替换为星号，保护用户隐私
   *
   * @param openid - 微信用户 openid
   * @returns 脱敏后的 openid，格式为 "abcd****efgh"
   */
  private maskOpenid(openid: string): string {
    if (openid.length <= 8) {
      return openid;
    }
    return `${openid.slice(0, 4)}****${openid.slice(-4)}`;
  }
}

export const wechatService = new WechatService();
export default wechatService;
