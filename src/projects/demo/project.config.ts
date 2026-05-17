/**
 * Demo 项目配置
 *
 * Demo 演示项目的项目配置
 */

import { ProjectConfig } from '../../shared/project/types';
import demoRoutes from './routes';

const config: ProjectConfig = {
  // ========== 基本信息 ==========
  projectName: 'demo',
  displayName: 'Demo 演示项目',
  description: 'Demo 项目，用于演示和测试',
  version: '1.0.0',
  author: 'guojianhong',

  // ========== 数据库配置 ==========
  database: {
    name: 'demo_db',
    authSource: 'waisik_db', // 使用 waisik_db 作为认证数据库
    options: {
      maxPoolSize: 5,
      minPoolSize: 1
    }
  },

  // ========== 路由配置 ==========
  routes: {
    prefix: '/api/v1/demo',
    factory: () => demoRoutes, // demo 项目不需要 connection 参数
  },

  // ========== 启用状态 ==========
  enabled: true,
  priority: 5, // 优先级较低

  // ========== 依赖管理 ==========
  // dependencies: [], // 无依赖

  // ========== 健康检查 ==========
  health: {
    enabled: true,
    endpoint: '/health'
  },

  // ========== 生命周期钩子 ==========
  onBeforeLoad: async () => {
    console.log('Demo project is about to load...');
  },

  onAfterLoad: async () => {
    console.log('Demo project loaded successfully!');
  },

  // ========== 自定义配置 ==========
  custom: {
    // Demo 项目特定配置
    features: {
      enableDebugMode: true
    }
  }
};

export default config;
