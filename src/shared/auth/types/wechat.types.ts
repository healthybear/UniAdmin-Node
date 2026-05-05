/**
 * 微信 code2Session 响应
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
