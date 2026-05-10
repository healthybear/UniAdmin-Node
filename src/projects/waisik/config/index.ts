/**
 * Waisik 项目配置
 *
 * 定义 Waisik 探店小程序后台的核心配置项
 * 包括项目名称、数据库名称、路由前缀等
 */

export default {
  // 项目名称
  projectName: 'waisik',

  // 独立数据库名称
  database: 'waisik_db',

  // 路由配置
  routes: {
    // API 路由前缀
    prefix: '/api/v1/waisik'
  },

  // 图片上传配置
  upload: {
    // 本地存储路径
    localPath: 'public/uploads/waisik',
    // 允许的图片格式
    allowedFormats: ['image/jpeg', 'image/png', 'image/webp'],
    // 最大文件大小（5MB）
    maxSize: 5 * 1024 * 1024
  }
};
