/**
 * 服务器配置模块
 *
 * 提供服务器运行模式配置，支持 HTTP 和 HTTPS
 * 支持三种运行模式：local（本地开发）、ngrok（真机测试）、production（生产部署）
 */

import * as fs from 'fs';
import * as path from 'path';
import type { SSLConfig, SSLValidationResult } from './ssl.config';

export type { SSLConfig, SSLValidationResult } from './ssl.config';

/**
 * 服务器运行模式
 */
export type ServerMode = 'local' | 'ngrok' | 'production';

/**
 * HTTP 服务器配置
 */
export interface HTTPConfig {
  /** 是否启用 HTTP */
  enabled: boolean;

  /** HTTP 监听端口 */
  port: number;
}

/**
 * 服务器配置接口
 */
export interface ServerConfig {
  /** 运行模式 */
  mode: ServerMode;

  /** HTTP 配置 */
  http: HTTPConfig;

  /** HTTPS 配置 */
  https: SSLConfig;

  /** 公开访问地址（用于生成回调 URL 等） */
  publicUrl: string;
}

/**
 * 加载服务器配置
 *
 * 从环境变量加载配置，支持三种运行模式
 * 配置优先级：环境变量 > .env.local > .env.{mode} > .env > 默认值
 *
 * @returns 服务器配置对象
 */
export function loadServerConfig(): ServerConfig {
  // 获取运行模式
  const mode = (process.env.SERVER_MODE || 'local') as ServerMode;

  // HTTP 配置
  const httpEnabled = process.env.ENABLE_HTTP !== 'false'; // 默认启用
  const httpPort = parseInt(process.env.PORT || '3000', 10);

  // HTTPS 配置
  const httpsEnabled = process.env.ENABLE_HTTPS === 'true'; // 默认禁用
  const httpsPort = parseInt(process.env.HTTPS_PORT || '3443', 10);
  const certPath = process.env.SSL_CERT_PATH || 'src/ssl/local/cert.pem';
  const keyPath = process.env.SSL_KEY_PATH || 'src/ssl/local/key.pem';
  const caPath = process.env.SSL_CA_PATH;
  const passphrase = process.env.SSL_PASSPHRASE;

  // 公开访问地址
  let publicUrl = process.env.PUBLIC_URL || '';
  if (!publicUrl) {
    // 根据模式自动生成默认 URL
    if (mode === 'local') {
      const protocol = httpsEnabled ? 'https' : 'http';
      const port = httpsEnabled ? httpsPort : httpPort;
      publicUrl = `${protocol}://localhost:${port}`;
    } else if (mode === 'ngrok') {
      publicUrl = 'https://your-ngrok-url.ngrok.io'; // 需要手动配置
    } else {
      publicUrl = 'https://your-domain.com'; // 需要手动配置
    }
  }

  return {
    mode,
    http: {
      enabled: httpEnabled,
      port: httpPort,
    },
    https: {
      enabled: httpsEnabled,
      port: httpsPort,
      certPath: resolvePath(certPath),
      keyPath: resolvePath(keyPath),
      caPath: caPath ? resolvePath(caPath) : undefined,
      passphrase,
      certificateType: detectCertificateType(certPath),
    },
    publicUrl,
  };
}

/**
 * 验证 SSL 配置
 *
 * 检查证书文件是否存在、格式是否有效等
 *
 * @param config - SSL 配置对象
 * @returns 验证结果
 */
export function validateSSLConfig(config: SSLConfig): SSLValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 如果未启用 HTTPS，跳过验证
  if (!config.enabled) {
    return { valid: true, errors, warnings };
  }

  // 检查必需字段
  if (!config.certPath) {
    errors.push('SSL 证书路径未配置（SSL_CERT_PATH）');
  }

  if (!config.keyPath) {
    errors.push('SSL 私钥路径未配置（SSL_KEY_PATH）');
  }

  // 检查证书文件是否存在
  if (config.certPath && !fs.existsSync(config.certPath)) {
    errors.push(`SSL 证书文件不存在: ${config.certPath}`);
  }

  if (config.keyPath && !fs.existsSync(config.keyPath)) {
    errors.push(`SSL 私钥文件不存在: ${config.keyPath}`);
  }

  // 检查 CA 证书（可选）
  if (config.caPath && !fs.existsSync(config.caPath)) {
    warnings.push(`SSL CA 证书文件不存在: ${config.caPath}`);
  }

  // 检查证书文件格式（简单检查）
  if (config.certPath && fs.existsSync(config.certPath)) {
    try {
      const certContent = fs.readFileSync(config.certPath, 'utf-8');
      if (!certContent.includes('BEGIN CERTIFICATE')) {
        errors.push(`SSL 证书文件格式无效: ${config.certPath}`);
      }
    } catch (error) {
      errors.push(`无法读取 SSL 证书文件: ${config.certPath}`);
    }
  }

  // 检查私钥文件格式（简单检查）
  if (config.keyPath && fs.existsSync(config.keyPath)) {
    try {
      const keyContent = fs.readFileSync(config.keyPath, 'utf-8');
      if (!keyContent.includes('BEGIN') || !keyContent.includes('PRIVATE KEY')) {
        errors.push(`SSL 私钥文件格式无效: ${config.keyPath}`);
      }
    } catch (error) {
      errors.push(`无法读取 SSL 私钥文件: ${config.keyPath}`);
    }
  }

  // 检查端口范围
  if (config.port < 1 || config.port > 65535) {
    errors.push(`HTTPS 端口无效: ${config.port}（有效范围: 1-65535）`);
  }

  // 警告：使用自签名证书
  if (config.certificateType === 'self-signed') {
    warnings.push('使用自签名证书，浏览器会显示安全警告');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * 解析路径
 *
 * 支持相对路径和绝对路径
 * 相对路径从项目根目录解析
 *
 * @param filePath - 文件路径
 * @returns 绝对路径
 */
function resolvePath(filePath: string): string {
  if (path.isAbsolute(filePath)) {
    return filePath;
  }

  // 相对路径从项目根目录解析
  const projectRoot = path.resolve(__dirname, '../..');
  return path.resolve(projectRoot, filePath);
}

/**
 * 检测证书类型
 *
 * 根据证书路径或内容推断证书类型
 *
 * @param certPath - 证书文件路径
 * @returns 证书类型
 */
function detectCertificateType(certPath: string): SSLConfig['certificateType'] {
  if (!certPath) {
    return 'unknown';
  }

  // 根据路径推断
  if (certPath.includes('mkcert')) {
    return 'mkcert';
  }

  if (certPath.includes('letsencrypt')) {
    return 'letsencrypt';
  }

  if (certPath.includes('local') || certPath.includes('self-signed')) {
    return 'self-signed';
  }

  // 默认为未知类型
  return 'unknown';
}

/**
 * 记录配置信息
 *
 * 输出当前服务器配置到控制台，用于调试
 *
 * @param config - 服务器配置对象
 */
export function logServerConfig(config: ServerConfig): void {
  console.log('\n========== 服务器配置 ==========');
  console.log(`运行模式: ${config.mode}`);
  console.log(`公开地址: ${config.publicUrl}`);

  console.log('\nHTTP 配置:');
  console.log(`  启用: ${config.http.enabled ? '是' : '否'}`);
  if (config.http.enabled) {
    console.log(`  端口: ${config.http.port}`);
  }

  console.log('\nHTTPS 配置:');
  console.log(`  启用: ${config.https.enabled ? '是' : '否'}`);
  if (config.https.enabled) {
    console.log(`  端口: ${config.https.port}`);
    console.log(`  证书路径: ${config.https.certPath}`);
    console.log(`  私钥路径: ${config.https.keyPath}`);
    console.log(`  证书类型: ${config.https.certificateType || 'unknown'}`);

    // 验证配置
    const validation = validateSSLConfig(config.https);
    if (!validation.valid) {
      console.log('\n⚠️  HTTPS 配置验证失败:');
      validation.errors.forEach((error) => console.log(`  ❌ ${error}`));
    }
    if (validation.warnings.length > 0) {
      console.log('\n⚠️  HTTPS 配置警告:');
      validation.warnings.forEach((warning) => console.log(`  ⚠️  ${warning}`));
    }
  }

  console.log('================================\n');
}
