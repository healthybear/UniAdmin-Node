/**
 * HTTPS 服务器模块
 *
 * 提供 HTTPS 服务器的创建和启动功能
 * 支持多种证书类型：自签名、mkcert、Let's Encrypt、商业证书
 */

import * as https from 'https';
import * as fs from 'fs';
import { Application } from 'express';
import type { SSLConfig } from '../config/server.config';
import { validateSSLConfig } from '../config/server.config';

/**
 * 创建并启动 HTTPS 服务器
 *
 * @param app - Express 应用实例
 * @param config - SSL 配置
 * @returns HTTPS 服务器实例，如果配置无效则返回 null
 */
export function createHTTPSServer(app: Application, config: SSLConfig): https.Server | null {
  // 验证配置
  const validation = validateSSLConfig(config);
  if (!validation.valid) {
    console.error('\n❌ HTTPS 配置验证失败:');
    validation.errors.forEach((error) => console.error(`  - ${error}`));
    console.error('跳过 HTTPS 服务器启动\n');
    return null;
  }

  // 显示警告
  if (validation.warnings.length > 0) {
    console.warn('\n⚠️  HTTPS 配置警告:');
    validation.warnings.forEach((warning) => console.warn(`  - ${warning}`));
    console.warn('');
  }

  try {
    // 读取证书文件
    const options: https.ServerOptions = {
      cert: fs.readFileSync(config.certPath),
      key: fs.readFileSync(config.keyPath),
    };

    // 可选：CA 证书
    if (config.caPath) {
      options.ca = fs.readFileSync(config.caPath);
    }

    // 可选：私钥密码
    if (config.passphrase) {
      options.passphrase = config.passphrase;
    }

    // 创建 HTTPS 服务器
    const server = https.createServer(options, app);

    server.listen(config.port, () => {
      console.log(`✓ HTTPS 服务器启动成功`);
      console.log(`  地址: https://localhost:${config.port}`);
      console.log(`  证书类型: ${config.certificateType || 'unknown'}`);
    });

    // 错误处理
    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ HTTPS 端口 ${config.port} 已被占用`);
      } else {
        console.error(`❌ HTTPS 服务器启动失败:`, error.message);
      }
      // 不退出进程，允许 HTTP 服务器继续运行
    });

    return server;
  } catch (error) {
    console.error('\n❌ HTTPS 服务器创建失败:');
    if (error instanceof Error) {
      console.error(`  ${error.message}`);
    }
    console.error('跳过 HTTPS 服务器启动\n');
    return null;
  }
}

/**
 * 优雅关闭 HTTPS 服务器
 *
 * @param server - HTTPS 服务器实例
 * @param timeout - 超时时间（毫秒），默认 10 秒
 * @returns Promise，关闭完成时 resolve
 */
export function shutdownHTTPSServer(server: https.Server, timeout: number = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log('正在关闭 HTTPS 服务器...');

    // 停止接受新连接
    server.close((err) => {
      if (err) {
        console.error('HTTPS 服务器关闭失败:', err.message);
        reject(err);
      } else {
        console.log('✓ HTTPS 服务器已关闭');
        resolve();
      }
    });

    // 强制关闭超时
    setTimeout(() => {
      console.warn('⚠️  HTTPS 服务器关闭超时，强制退出');
      resolve();
    }, timeout);
  });
}
