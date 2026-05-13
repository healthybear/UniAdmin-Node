/**
 * 服务器启动入口
 *
 * 统一管理 HTTP 和 HTTPS 服务器的启动和关闭
 * 根据配置决定启动哪些服务器
 */

import * as http from 'http';
import * as https from 'https';
import { Application } from 'express';
import { ServerConfig, logServerConfig } from '../config/server.config';
import { createHTTPServer, shutdownHTTPServer } from './http.server';
import { createHTTPSServer, shutdownHTTPSServer } from './https.server';

/**
 * 服务器实例集合
 */
export interface ServerInstances {
  http?: http.Server;
  https?: https.Server;
}

/**
 * 启动服务器
 *
 * 根据配置启动 HTTP 和/或 HTTPS 服务器
 *
 * @param app - Express 应用实例
 * @param config - 服务器配置
 * @returns 服务器实例集合
 */
export function startServers(app: Application, config: ServerConfig): ServerInstances {
  const servers: ServerInstances = {};

  // 记录配置信息
  logServerConfig(config);

  // 启动 HTTP 服务器
  if (config.http.enabled) {
    servers.http = createHTTPServer(app, config.http);
  }

  // 启动 HTTPS 服务器
  if (config.https.enabled) {
    const httpsServer = createHTTPSServer(app, config.https);
    if (httpsServer) {
      servers.https = httpsServer;
    }
  }

  // 检查是否至少启动了一个服务器
  if (!servers.http && !servers.https) {
    console.error('\n❌ 错误：没有启动任何服务器');
    console.error('请检查配置，至少启用 HTTP 或 HTTPS\n');
    process.exit(1);
  }

  // 设置优雅关闭
  setupGracefulShutdown(servers);

  return servers;
}

/**
 * 设置优雅关闭
 *
 * 监听进程信号，优雅关闭所有服务器
 *
 * @param servers - 服务器实例集合
 */
function setupGracefulShutdown(servers: ServerInstances): void {
  const shutdown = async (signal: string) => {
    console.log(`\n收到 ${signal} 信号，开始优雅关闭...`);

    const shutdownPromises: Promise<void>[] = [];

    // 关闭 HTTP 服务器
    if (servers.http) {
      shutdownPromises.push(shutdownHTTPServer(servers.http));
    }

    // 关闭 HTTPS 服务器
    if (servers.https) {
      shutdownPromises.push(shutdownHTTPSServer(servers.https));
    }

    try {
      await Promise.all(shutdownPromises);
      console.log('✓ 所有服务器已关闭');
      process.exit(0);
    } catch (error) {
      console.error('服务器关闭过程中出现错误:', error);
      process.exit(1);
    }
  };

  // 监听关闭信号
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
