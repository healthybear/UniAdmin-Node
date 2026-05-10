/**
 * 探店笔记路由
 *
 * 定义探店笔记相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { ExploreRecordController } from '../controllers/explore-record.controller';

/**
 * 创建探店笔记路由
 * @param connection - 数据库连接
 */
export function createExploreRecordRoutes(connection: Connection): Router {
  const router = Router();
  const exploreRecordController = new ExploreRecordController(connection);

  /**
   * @route   GET /api/v1/waisik/explore-records
   * @desc    获取探店笔记列表
   * @access  Public
   */
  router.get('/', asyncHandler(exploreRecordController.getExploreRecordList));

  /**
   * @route   GET /api/v1/waisik/explore-records/:id
   * @desc    获取探店笔记详情
   * @access  Public
   */
  router.get('/:id', asyncHandler(exploreRecordController.getExploreRecordDetail));

  /**
   * @route   POST /api/v1/waisik/explore-records
   * @desc    创建探店笔记
   * @access  Private
   */
  router.post('/', authenticate, asyncHandler(exploreRecordController.createExploreRecord));

  /**
   * @route   PUT /api/v1/waisik/explore-records/:id
   * @desc    更新探店笔记
   * @access  Private
   */
  router.put('/:id', authenticate, asyncHandler(exploreRecordController.updateExploreRecord));

  /**
   * @route   DELETE /api/v1/waisik/explore-records/:id
   * @desc    删除探店笔记
   * @access  Private
   */
  router.delete('/:id', authenticate, asyncHandler(exploreRecordController.deleteExploreRecord));

  return router;
}
