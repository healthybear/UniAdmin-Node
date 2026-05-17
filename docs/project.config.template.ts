/**
 * 项目配置模板
 *
 * 复制此文件到 src/projects/your-project/project.config.ts
 * 并根据实际需求修改配置
 */

import { ProjectConfig } from '../../shared/project/types';
import { Router } from 'express';
import { Connection } from 'mongoose';

const config: ProjectConfig = {
  // ========== 基本信息（必需）==========
  projectName: 'your-project',         // 项目唯一标识（小写、连字符、下划线）
  displayName: '你的项目名称',          // 显示名称
  description: '项目功能描述',          // 项目描述
  version: '1.0.0',                    // 版本号
  author: 'your-name',                 // 作者

  // ========== 数据库配置（必需）==========
  database: {
    name: 'your_project_db',           // 数据库名称（必需）
    authSource: 'admin',               // 认证数据库（可选，默认使用 admin）
    options: {                         // MongoDB 连接选项（可选）
      maxPoolSize: 10,                 // 最大连接池大小
      minPoolSize: 2,                  // 最小连接池大小
      // 更多选项参考 MongoDB 文档
    }
  },

  // ========== 路由配置（必需）==========
  routes: {
    prefix: '/api/v1/your-project',    // 路由前缀（必需，必须以 / 开头）

    // 路由工厂函数（必需）
    // 接收数据库连接，返回 Express Router 实例
    factory: (connection: Connection) => {
      const router = Router();

      // 示例路由
      router.get('/test', (req, res) => {
        res.json({
          message: 'Your project is working!',
          database: connection.name
        });
      });

      // 添加更多路由...

      return router;
    },

    // 项目级中间件（可选）
    // 这些中间件会应用到该项目的所有路由
    middlewares: [
      // 示例：添加自定义中间件
      // (req, res, next) => {
      //   console.log(`Request to ${req.path}`);
      //   next();
      // }
    ]
  },

  // ========== 启用状态（可选）==========
  enabled: true,                       // 是否启用项目（默认 true）
  priority: 10,                        // 加载优先级（默认 0，数字越大越先加载）

  // ========== 依赖管理（可选）==========
  dependencies: [],                    // 依赖的其他项目名称数组
  // 示例：dependencies: ['base-project', 'auth-project']
  // 系统会确保依赖项先加载，并检测循环依赖

  // ========== 健康检查（可选）==========
  health: {
    enabled: true,                     // 是否启用健康检查（默认 false）
    endpoint: '/health',               // 健康检查端点（可选）

    // 自定义健康检查函数（可选）
    checker: async () => {
      // 执行健康检查逻辑
      // 返回 { status: 'healthy' | 'unhealthy' | 'degraded', details?: any }

      try {
        // 示例：检查外部服务
        // await someExternalService.ping();

        return {
          status: 'healthy',
          details: {
            message: 'All systems operational'
          }
        };
      } catch (error) {
        return {
          status: 'unhealthy',
          details: {
            error: error instanceof Error ? error.message : 'Unknown error'
          }
        };
      }
    }
  },

  // ========== 生命周期钩子（可选）==========

  // 加载前钩子
  // 在数据库连接建立前执行
  onBeforeLoad: async () => {
    console.log('Your project is about to load...');

    // 使用场景：
    // - 检查前置条件
    // - 初始化外部服务连接
    // - 加载配置文件
    // - 验证环境变量
  },

  // 加载后钩子
  // 在路由创建后执行
  onAfterLoad: async () => {
    console.log('Your project loaded successfully!');

    // 使用场景：
    // - 启动定时任务
    // - 注册事件监听器
    // - 预热缓存
    // - 发送启动通知
  },

  // 卸载前钩子
  // 在数据库连接关闭前执行
  onBeforeUnload: async () => {
    console.log('Your project is about to unload...');

    // 使用场景：
    // - 停止定时任务
    // - 取消事件监听器
    // - 保存状态
    // - 完成正在进行的操作
  },

  // 卸载后钩子
  // 在数据库连接关闭后执行
  onAfterUnload: async () => {
    console.log('Your project unloaded successfully!');

    // 使用场景：
    // - 关闭外部连接
    // - 清理临时文件
    // - 记录卸载日志
    // - 发送关闭通知
  },

  // ========== 自定义配置（可选）==========
  custom: {
    // 项目特定的自定义配置
    // 可以在项目代码中通过 projectRegistry.getProject('your-project').custom 访问

    features: {
      enableCache: true,
      cacheExpiry: 3600,
      enableNotifications: false
    },

    externalServices: {
      apiUrl: 'https://api.example.com',
      apiKey: process.env.YOUR_PROJECT_API_KEY || ''
    },

    // 添加任何项目特定的配置...
  }
};

export default config;
