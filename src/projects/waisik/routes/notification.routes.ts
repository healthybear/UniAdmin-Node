/**
 * 通知路由
 *
 * 定义通知相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { NotificationController } from '../controllers/notification.controller';

/**
 * 创建通知路由
 * @param connection - 数据库连接
 */
export function createNotificationRoutes(connection: Connection): Router {
  const router = Router();
  const notificationController = new NotificationController(connection);

  /**
   * @route   GET /api/v1/waisik/notifications
   * @desc    查询通知列表
   * @access  Private
   */
  router.get('/', authenticate, asyncHandler(notificationController.getNotifications));

  /**
   * @route   GET /api/v1/waisik/notifications/unread-count
   * @desc    查询未读通知数量
   * @access  Private
   */
  router.get('/unread-count', authenticate, asyncHandler(notificationController.getUnreadCount));

  /**
   * @route   POST /api/v1/waisik/notifications/read-all
   * @desc    标记全部通知为已读
   * @access  Private
   */
  router.post('/read-all', authenticate, asyncHandler(notificationController.markAllAsRead));

  /**
   * @route   POST /api/v1/waisik/notifications/:id/read
   * @desc    标记通知为已读
   * @access  Private
   */
  router.post('/:id/read', authenticate, asyncHandler(notificationController.markAsRead));

  /**
   * @route   DELETE /api/v1/waisik/notifications/:id
   * @desc    删除通知
   * @access  Private
   */
  router.delete('/:id', authenticate, asyncHandler(notificationController.deleteNotification));

  return router;
}
