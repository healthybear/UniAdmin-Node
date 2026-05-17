/**
 * 项目配置类型定义
 *
 * 定义项目注册所需的所有配置接口
 */

import { Connection } from 'mongoose';
import { Router, RequestHandler } from 'express';

/**
 * 项目数据库配置
 */
export interface ProjectDatabaseConfig {
  /** 数据库名称 */
  name: string;

  /** 认证数据库（默认与 name 相同） */
  authSource?: string;

  /** Mongoose 连接选项 */
  options?: {
    maxPoolSize?: number;
    minPoolSize?: number;
    serverSelectionTimeoutMS?: number;
    socketTimeoutMS?: number;
    [key: string]: any;
  };
}

/**
 * 项目路由配置
 */
export interface ProjectRoutesConfig {
  /** 路由前缀（如 /api/v1/waisik） */
  prefix: string;

  /** 路由工厂函数，接收数据库连接，返回路由实例 */
  factory: (connection: Connection) => Router;

  /** 项目级中间件（在路由前执行） */
  middlewares?: RequestHandler[];
}

/**
 * 项目健康检查配置
 */
export interface ProjectHealthConfig {
  /** 是否启用健康检查 */
  enabled: boolean;

  /** 健康检查端点（相对于项目路由前缀） */
  endpoint?: string;

  /** 自定义健康检查函数 */
  checker?: () => Promise<{
    status: 'healthy' | 'unhealthy' | 'degraded';
    details?: Record<string, any>;
  }>;
}

/**
 * 项目配置接口
 */
export interface ProjectConfig {
  // ========== 基本信息 ==========

  /** 项目唯一标识（英文，用于内部识别） */
  projectName: string;

  /** 项目显示名称（中文，用于展示） */
  displayName?: string;

  /** 项目描述 */
  description?: string;

  /** 项目版本 */
  version?: string;

  /** 项目作者 */
  author?: string;

  // ========== 数据库配置 ==========

  /** 数据库配置 */
  database: ProjectDatabaseConfig;

  // ========== 路由配置 ==========

  /** 路由配置 */
  routes: ProjectRoutesConfig;

  // ========== 启用状态 ==========

  /** 是否启用该项目 */
  enabled: boolean;

  /** 加载优先级（数字越大越先加载，默认 0） */
  priority?: number;

  // ========== 依赖管理 ==========

  /** 依赖的其他项目（项目名称数组） */
  dependencies?: string[];

  // ========== 健康检查 ==========

  /** 健康检查配置 */
  health?: ProjectHealthConfig;

  // ========== 生命周期钩子 ==========

  /** 项目加载前钩子 */
  onBeforeLoad?: () => Promise<void>;

  /** 项目加载后钩子 */
  onAfterLoad?: () => Promise<void>;

  /** 项目卸载前钩子 */
  onBeforeUnload?: () => Promise<void>;

  /** 项目卸载后钩子 */
  onAfterUnload?: () => Promise<void>;

  // ========== 自定义配置 ==========

  /** 项目自定义配置（可以存放任何项目特定的配置） */
  custom?: Record<string, any>;
}

/**
 * 项目加载状态
 */
export enum ProjectLoadStatus {
  /** 未加载 */
  UNLOADED = 'unloaded',

  /** 加载中 */
  LOADING = 'loading',

  /** 已加载 */
  LOADED = 'loaded',

  /** 加载失败 */
  FAILED = 'failed',

  /** 已禁用 */
  DISABLED = 'disabled'
}

/**
 * 项目运行时信息
 */
export interface ProjectRuntimeInfo {
  /** 项目配置 */
  config: ProjectConfig;

  /** 加载状态 */
  status: ProjectLoadStatus;

  /** 数据库连接 */
  connection?: Connection;

  /** 路由实例 */
  router?: Router;

  /** 加载时间 */
  loadedAt?: Date;

  /** 错误信息（如果加载失败） */
  error?: Error;
}
