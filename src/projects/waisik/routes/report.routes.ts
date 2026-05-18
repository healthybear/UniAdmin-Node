/**
 * 举报路由
 *
 * 定义举报相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { ReportController } from '../controllers/report.controller';

/**
 * 创建举报路由
 * @param connection - 数据库连接
 */
export function createReportRoutes(connection: Connection): Router {
  const router = Router();
  const reportController = new ReportController(connection);

  /**
   * @route   POST /api/v1/waisik/reports
   * @desc    提交举报
   * @access  Private
   */
  router.post('/', authenticate, asyncHandler(reportController.submitReport));

  /**
   * @route   GET /api/v1/waisik/reports
   * @desc    查询举报列表（管理员）
   * @access  Private (Admin)
   */
  router.get('/', authenticate, asyncHandler(reportController.getReports));

  /**
   * @route   GET /api/v1/waisik/reports/my
   * @desc    查询我的举报记录
   * @access  Private
   */
  router.get('/my', authenticate, asyncHandler(reportController.getMyReports));

  /**
   * @route   GET /api/v1/waisik/reports/stats
   * @desc    举报统计（管理员）
   * @access  Private (Admin)
   */
  router.get('/stats', authenticate, asyncHandler(reportController.getReportStats));

  /**
   * @route   POST /api/v1/waisik/reports/:id/handle
   * @desc    处理举报（管理员）
   * @access  Private (Admin)
   */
  router.post('/:id/handle', authenticate, asyncHandler(reportController.handleReport));

  return router;
}
