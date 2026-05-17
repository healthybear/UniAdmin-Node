/**
 * Demo 项目配置 - 故意破坏用于测试错误隔离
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
    authSource: 'waisik_db',
    options: {
      maxPoolSize: 5,
      minPoolSize: 1
    }
  },

  // ========== 路由配置 ==========
  routes: {
    prefix: '/api/v1/demo',
    factory: () => demoRoutes,
  },

  // ========== 启用状态 ==========
  enabled: true,
  priority: 5,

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
    features: {
      enableDebugMode: true
    }
  }
};

export default config;
