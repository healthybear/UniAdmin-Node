/**
 * 搜索路由
 *
 * 定义搜索相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { SearchController } from '../controllers/search.controller';
import { authenticate } from '../../../shared/auth/middlewares/authenticate';

/**
 * 创建搜索路由
 * @param connection - 数据库连接
 */
export function createSearchRoutes(connection: Connection): Router {
  const router = Router();
  const searchController = new SearchController(connection);

  /**
   * @route   GET /api/v1/waisik/search
   * @desc    全局搜索
   * @access  Public
   */
  router.get('/', asyncHandler(searchController.globalSearch));

  /**
   * @route   GET /api/v1/waisik/search/shops
   * @desc    搜索店铺
   * @access  Public
   */
  router.get('/shops', asyncHandler(searchController.searchShops));

  /**
   * @route   GET /api/v1/waisik/search/records
   * @desc    搜索探店笔记
   * @access  Public
   */
  router.get('/records', asyncHandler(searchController.searchRecords));

  /**
   * @route   GET /api/v1/waisik/search/users
   * @desc    搜索用户
   * @access  Public
   */
  router.get('/users', asyncHandler(searchController.searchUsers));

  /**
   * @route   GET /api/v1/waisik/search/hot-keywords
   * @desc    获取热门搜索词
   * @access  Public
   */
  router.get('/hot-keywords', asyncHandler(searchController.getHotKeywords));

  /**
   * @route   GET /api/v1/waisik/search/history
   * @desc    获取搜索历史
   * @access  Private
   */
  router.get('/history', authenticate, asyncHandler(searchController.getSearchHistory));

  /**
   * @route   DELETE /api/v1/waisik/search/history
   * @desc    清空搜索历史
   * @access  Private
   */
  router.delete('/history', authenticate, asyncHandler(searchController.clearSearchHistory));

  return router;
}
