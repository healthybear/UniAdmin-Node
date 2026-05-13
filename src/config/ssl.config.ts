/**
 * SSL 配置模块
 *
 * 定义 SSL/TLS 证书相关的配置接口和类型
 * 支持多种证书类型：自签名、mkcert、Let's Encrypt、商业证书
 */

/**
 * SSL 证书类型
 */
export type SSLCertificateType = 'self-signed' | 'mkcert' | 'letsencrypt' | 'commercial' | 'unknown';

/**
 * SSL 配置接口
 */
export interface SSLConfig {
  /** 是否启用 HTTPS */
  enabled: boolean;

  /** HTTPS 监听端口 */
  port: number;

  /** 证书文件路径（PEM 格式） */
  certPath: string;

  /** 私钥文件路径（PEM 格式） */
  keyPath: string;

  /** 证书类型（用于日志记录） */
  certificateType?: SSLCertificateType;

  /** CA 证书路径（可选，用于证书链） */
  caPath?: string;

  /** 密码短语（如果私钥加密） */
  passphrase?: string;
}

/**
 * SSL 配置验证结果
 */
export interface SSLValidationResult {
  /** 是否有效 */
  valid: boolean;

  /** 错误信息列表 */
  errors: string[];

  /** 警告信息列表 */
  warnings: string[];
}
