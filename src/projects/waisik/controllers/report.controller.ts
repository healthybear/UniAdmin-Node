/**
 * 举报控制器
 *
 * 处理举报相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { z } from 'zod';
import { ReportService } from '../services/report.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';

/**
 * 提交举报 DTO Schema
 */
const SubmitReportSchema = z.object({
  targetType: z.enum(['record', 'comment', 'user'], {
    errorMap: () => ({ message: '举报对象类型必须是 record、comment 或 user' }),
  }),
  targetId: z.string().min(1, '被举报对象 ID 不能为空'),
  reason: z.enum(['spam', 'inappropriate', 'fake', 'other'], {
    errorMap: () => ({ message: '举报原因必须是 spam、inappropriate、fake 或 other' }),
  }),
  description: z.string().min(1, '详细说明不能为空').max(500, '详细说明不能超过 500 字符'),
});

/**
 * 查询举报列表 Query Schema
 */
const GetReportsQuerySchema = z.object({
  status: z.enum(['pending', 'processing', 'resolved', 'rejected']).optional(),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 处理举报 DTO Schema
 */
const HandleReportSchema = z.object({
  status: z.enum(['resolved', 'rejected'], {
    errorMap: () => ({ message: '处理结果必须是 resolved 或 rejected' }),
  }),
  handleResult: z.string().min(1, '处理结果说明不能为空').max(500, '处理结果说明不能超过 500 字符'),
});

/**
 * 分页 Query Schema
 */
const PaginationQuerySchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 举报控制器类
 */
export class ReportController {
  private reportService: ReportService;

  constructor(connection: Connection) {
    this.reportService = new ReportService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/reports:
   *   post:
   *     summary: 提交举报
   *     description: 举报笔记、评论或用户（需要登录）
   *     tags:
   *       - Waisik - 举报
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - targetType
   *               - targetId
   *               - reason
   *               - description
   *             properties:
   *               targetType:
   *                 type: string
   *                 enum: [record, comment, user]
   *                 description: 举报对象类型
   *               targetId:
   *                 type: string
   *                 description: 被举报对象 ID
   *               reason:
   *                 type: string
   *                 enum: [spam, inappropriate, fake, other]
   *                 description: 举报原因
   *               description:
   *                 type: string
   *                 description: 详细说明（1-500 字符）
   *     responses:
   *       200:
   *         description: 举报成功
   *       400:
   *         description: 参数错误或已举报
   *       401:
   *         description: 未登录
   *       404:
   *         description: 被举报对象不存在
   */
  submitReport = async (req: Request, res: Response) => {
    const reporterId = req.user!.id;
    const dto = Validator.validate(SubmitReportSchema, req.body);

    const report = await this.reportService.submitReport(
      reporterId,
      dto.targetType,
      dto.targetId,
      dto.reason,
      dto.description
    );

    return successResponse(res, report, '举报成功，我们会尽快处理');
  };

  /**
   * @swagger
   * /v1/waisik/reports:
   *   get:
   *     summary: 查询举报列表
   *     description: 查询所有举报记录（管理员）
   *     tags:
   *       - Waisik - 举报
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *           enum: [pending, processing, resolved, rejected]
   *         description: 举报状态（可选）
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
   *       403:
   *         description: 无权限
   */
  getReports = async (req: Request, res: Response) => {
    const query = Validator.validate(GetReportsQuerySchema, req.query);

    const result = await this.reportService.getReports(
      query.status,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/reports/{id}/handle:
   *   post:
   *     summary: 处理举报
   *     description: 处理举报记录（管理员）
   *     tags:
   *       - Waisik - 举报
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 举报 ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - status
   *               - handleResult
   *             properties:
   *               status:
   *                 type: string
   *                 enum: [resolved, rejected]
   *                 description: 处理结果
   *               handleResult:
   *                 type: string
   *                 description: 处理结果说明（1-500 字符）
   *     responses:
   *       200:
   *         description: 处理成功
   *       400:
   *         description: 参数错误
   *       401:
   *         description: 未登录
   *       403:
   *         description: 无权限
   *       404:
   *         description: 举报不存在
   */
  handleReport = async (req: Request, res: Response) => {
    const handlerId = req.user!.id;
    const reportId = req.params.id;
    const dto = Validator.validate(HandleReportSchema, req.body);

    await this.reportService.handleReport(
      handlerId,
      reportId,
      dto.status,
      dto.handleResult
    );

    return successResponse(res, null, '处理成功');
  };

  /**
   * @swagger
   * /v1/waisik/reports/my:
   *   get:
   *     summary: 查询我的举报记录
   *     description: 查询当前用户的举报记录（需要登录）
   *     tags:
   *       - Waisik - 举报
   *     security:
   *       - bearerAuth: []
   *     parameters:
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
  getMyReports = async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const query = Validator.validate(PaginationQuerySchema, req.query);

    const result = await this.reportService.getMyReports(
      userId,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/reports/stats:
   *   get:
   *     summary: 举报统计
   *     description: 查询举报统计数据（管理员）
   *     tags:
   *       - Waisik - 举报
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   *       403:
   *         description: 无权限
   */
  getReportStats = async (req: Request, res: Response) => {
    const stats = await this.reportService.getReportStats();

    return successResponse(res, stats);
  };
}
