import axios from 'axios';
import config from '../../../config';
import { logger } from '../../utils/logger';
import { BusinessError } from '../../errors/BusinessError';
import { ERROR_CODES } from '../../constants/errorCodes';
import { WechatCode2SessionResponse, WechatLoginResult } from '../types/wechat.types';

class WechatService {
  private readonly code2SessionUrl = 'https://api.weixin.qq.com/sns/jscode2session';

  /**
   * 微信小程序登录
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
