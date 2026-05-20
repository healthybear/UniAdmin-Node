/**
 * 通知控制器
 *
 * 处理通知相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { z } from 'zod';
import { NotificationService } from '../services/notification.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';

/**
 * 查询通知列表 Query Schema
 */
const GetNotificationsQuerySchema = z.object({
  isRead: z
    .string()
    .optional()
    .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 通知控制器类
 */
export class NotificationController {
  private notificationService: NotificationService;

  constructor(connection: Connection) {
    this.notificationService = new NotificationService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/notifications:
   *   get:
   *     summary: 查询通知列表
   *     description: 查询当前用户的通知列表（需要登录）
   *     tags:
   *       - Waisik - 通知
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: isRead
   *         schema:
   *           type: boolean
   *         description: 是否已读（可选）
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getNotifications = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const query = Validator.validate(GetNotificationsQuerySchema, req.query);

    const result = await this.notificationService.getNotifications(
      userId,
      query.isRead,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/notifications/unread-count:
   *   get:
   *     summary: 查询未读通知数量
   *     description: 查询当前用户的未读通知数量（需要登录）
   *     tags:
   *       - Waisik - 通知
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUnreadCount = async (req: Request, res: Response) => {
    const userId = req.user!.userId;

    const count = await this.notificationService.getUnreadCount(userId);

    return successResponse(res, { count });
  };

  /**
   * @swagger
   * /v1/waisik/notifications/{id}/read:
   *   post:
   *     summary: 标记通知为已读
   *     description: 标记单条通知为已读（需要登录）
   *     tags:
   *       - Waisik - 通知
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 通知 ID
   *     responses:
   *       200:
   *         description: 标记成功
   *       401:
   *         description: 未登录
   *       403:
   *         description: 无权操作
   *       404:
   *         description: 通知不存在
   */
  markAsRead = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const notificationId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    await this.notificationService.markAsRead(userId, notificationId);

    return successResponse(res, null, '标记成功');
  };

  /**
   * @swagger
   * /v1/waisik/notifications/read-all:
   *   post:
   *     summary: 标记全部通知为已读
   *     description: 标记当前用户的全部通知为已读（需要登录）
   *     tags:
   *       - Waisik - 通知
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 标记成功
   *       401:
   *         description: 未登录
   */
  markAllAsRead = async (req: Request, res: Response) => {
    const userId = req.user!.userId;

    await this.notificationService.markAllAsRead(userId);

    return successResponse(res, null, '全部标记为已读');
  };

  /**
   * @swagger
   * /v1/waisik/notifications/{id}:
   *   delete:
   *     summary: 删除通知
   *     description: 删除单条通知（需要登录）
   *     tags:
   *       - Waisik - 通知
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 通知 ID
   *     responses:
   *       200:
   *         description: 删除成功
   *       401:
   *         description: 未登录
   *       403:
   *         description: 无权操作
   *       404:
   *         description: 通知不存在
   */
  deleteNotification = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const notificationId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    await this.notificationService.deleteNotification(userId, notificationId);

    return successResponse(res, null, '删除成功');
  };
}
