/**
 * 分类路由
 *
 * 定义分类相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { CategoryController } from '../controllers/category.controller';

/**
 * 创建分类路由
 * @param connection - 数据库连接
 */
export function createCategoryRoutes(connection: Connection): Router {
  const router = Router();
  const categoryController = new CategoryController(connection);

  /**
   * @route   GET /api/v1/waisik/categories
   * @desc    获取分类列表
   * @access  Public
   */
  router.get('/', asyncHandler(categoryController.getCategoryList));

  return router;
}
