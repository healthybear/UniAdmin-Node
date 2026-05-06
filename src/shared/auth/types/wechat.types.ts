/**
 * 微信登录相关类型定义
 *
 * 定义微信小程序登录的请求响应类型
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

/**
 * 微信 code2Session 响应
 * 微信 API 返回的原始响应数据
 */
export interface WechatCode2SessionResponse {
  openid: string;
  session_key: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

/**
 * 微信用户信息
 */
export interface WechatUserInfo {
  openid: string;
  unionid?: string;
  sessionKey: string;
}

/**
 * 微信登录结果
 */
export interface WechatLoginResult {
  openid: string;
  unionid?: string;
  sessionKey: string;
}
