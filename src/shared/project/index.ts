/**
 * 项目管理模块
 *
 * 统一导出项目注册、加载和管理相关的所有功能
 */

export * from './types';
export * from './ProjectRegistry';
export * from './ProjectLoader';

// 导出单例实例
export { projectRegistry } from './ProjectRegistry';
export { projectLoader } from './ProjectLoader';
