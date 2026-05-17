/**
 * Waisik 项目配置
 *
 * Waisik 探店小程序后台管理系统的项目配置
 */

import { ProjectConfig } from '../../shared/project/types';
import { createWaisikRoutes } from './routes';

const config: ProjectConfig = {
  // ========== 基本信息 ==========
  projectName: 'waisik',
  displayName: 'Waisik 探店小程序',
  description: '探店小程序后台管理系统，提供店铺管理、探店记录、收藏点赞等功能',
  version: '1.0.0',
  author: 'guojianhong',

  // ========== 数据库配置 ==========
  database: {
    name: 'waisik_db',
    authSource: 'waisik_db',
    options: {
      maxPoolSize: 10,
      minPoolSize: 2
    }
  },

  // ========== 路由配置 ==========
  routes: {
    prefix: '/api/v1/waisik',
    factory: (connection) => createWaisikRoutes(connection),
    // 可以添加项目级中间件
    // middlewares: [someMiddleware]
  },

  // ========== 启用状态 ==========
  enabled: true,
  priority: 10, // 优先级较高

  // ========== 依赖管理 ==========
  // dependencies: [], // 如果依赖其他项目，在这里声明

  // ========== 健康检查 ==========
  health: {
    enabled: true,
    endpoint: '/health',
    checker: async () => {
      // 自定义健康检查逻辑
      // 例如：检查关键服务是否可用
      return {
        status: 'healthy',
        details: {
          service: 'waisik',
          timestamp: new Date().toISOString()
        }
      };
    }
  },

  // ========== 生命周期钩子 ==========
  onBeforeLoad: async () => {
    // 项目加载前的初始化工作
    // 例如：创建必要的目录、检查依赖等
    console.log('Waisik project is about to load...');
  },

  onAfterLoad: async () => {
    // 项目加载后的工作
    // 例如：启动定时任务、预热缓存等
    console.log('Waisik project loaded successfully!');
  },

  // ========== 自定义配置 ==========
  custom: {
    // 图片上传配置
    upload: {
      localPath: 'public/uploads/waisik',
      allowedFormats: ['image/jpeg', 'image/png', 'image/webp'],
      maxSize: 5 * 1024 * 1024 // 5MB
    },

    // 其他项目特定配置
    features: {
      enableRecommendation: true,
      enableSocialSharing: true
    }
  }
};

export default config;
