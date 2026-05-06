/**
 * Demo 项目配置
 *
 * Demo 项目的配置信息
 * 包括项目名称、数据库名称和路由前缀
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

/** Demo 项目配置对象 */
export const demoConfig = {
  /** 项目名称 */
  projectName: 'demo',
  database: {
    /** 数据库名称 */
    name: 'demo_db',
  },
  routes: {
    /** 路由前缀 */
    prefix: '/api/v1/demo',
  },
};
