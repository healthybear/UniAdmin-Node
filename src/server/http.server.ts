/**
 * HTTP 服务器模块
 *
 * 提供 HTTP 服务器的创建和启动功能
 */

import * as http from 'http';
import { Application } from 'express';
import { HTTPConfig } from '../config/server.config';

/**
 * 创建并启动 HTTP 服务器
 *
 * @param app - Express 应用实例
 * @param config - HTTP 配置
 * @returns HTTP 服务器实例
 */
export function createHTTPServer(app: Application, config: HTTPConfig): http.Server {
  const server = http.createServer(app);

  server.listen(config.port, () => {
    console.log(`✓ HTTP 服务器启动成功`);
    console.log(`  地址: http://localhost:${config.port}`);
  });

  // 错误处理
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`❌ HTTP 端口 ${config.port} 已被占用`);
    } else {
      console.error(`❌ HTTP 服务器启动失败:`, error.message);
    }
    process.exit(1);
  });

  return server;
}

/**
 * 优雅关闭 HTTP 服务器
 *
 * @param server - HTTP 服务器实例
 * @param timeout - 超时时间（毫秒），默认 10 秒
 * @returns Promise，关闭完成时 resolve
 */
export function shutdownHTTPServer(server: http.Server, timeout: number = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log('正在关闭 HTTP 服务器...');

    // 停止接受新连接
    server.close((err) => {
      if (err) {
        console.error('HTTP 服务器关闭失败:', err.message);
        reject(err);
      } else {
        console.log('✓ HTTP 服务器已关闭');
        resolve();
      }
    });

    // 强制关闭超时
    setTimeout(() => {
      console.warn('⚠️  HTTP 服务器关闭超时，强制退出');
      resolve();
    }, timeout);
  });
}
