/**
 * 探店笔记控制器
 *
 * 处理探店笔记相关的 HTTP 请求
 * 包括列表查询、详情查询、创建、更新、删除等功能
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { ExploreRecordService } from '../services/explore-record.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';
import {
  CreateExploreRecordSchema,
  UpdateExploreRecordSchema,
  ExploreRecordListQuerySchema,
} from '../types/explore-record.types';

/**
 * 探店笔记控制器类
 */
export class ExploreRecordController {
  private exploreRecordService: ExploreRecordService;

  constructor(connection: Connection) {
    this.exploreRecordService = new ExploreRecordService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/explore-records:
   *   get:
   *     summary: 获取探店笔记列表
   *     description: 分页查询探店笔记列表，支持多种筛选条件
   *     tags:
   *       - Waisik - 探店笔记
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: number
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: number
   *           default: 10
   *         description: 每页数量
   *       - in: query
   *         name: shopId
   *         schema:
   *           type: string
   *         description: 店铺ID
   *       - in: query
   *         name: userId
   *         schema:
   *           type: string
   *         description: 用户ID
   *     responses:
   *       200:
   *         description: 获取成功
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 code:
   *                   type: number
   *                   example: 0
   *                 message:
   *                   type: string
   *                   example: "获取探店笔记列表成功"
   *                 data:
   *                   type: object
   *                   properties:
   *                     items:
   *                       type: array
   *                       items:
   *                         type: object
   *                     total:
   *                       type: number
   *                     page:
   *                       type: number
   *                     limit:
   *                       type: number
   *                 timestamp:
   *                   type: number
   */
  getExploreRecordList = async (req: Request, res: Response) => {
    const query = Validator.validate(ExploreRecordListQuerySchema, {
      ...req.query,
    });

    const userId = req.user?.userId;
    const result = await this.exploreRecordService.getExploreRecordList(query, userId);

    successResponse(res, result, '获取探店笔记列表成功');
  };

  /**
   * @swagger
   * /v1/waisik/explore-records/{id}:
   *   get:
   *     summary: 获取探店笔记详情
   *     description: 根据笔记ID获取详细信息
   *     tags:
   *       - Waisik - 探店笔记
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 笔记ID
   *     responses:
   *       200:
   *         description: 获取成功
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 code:
   *                   type: number
   *                   example: 0
   *                 message:
   *                   type: string
   *                   example: "获取探店笔记详情成功"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       404:
   *         description: 笔记不存在
   */
  getExploreRecordDetail = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.userId;

    const result = await this.exploreRecordService.getExploreRecordDetail(String(id), userId);

    successResponse(res, result, '获取探店笔记详情成功');
  };

  /**
   * @swagger
   * /v1/waisik/explore-records:
   *   post:
   *     summary: 创建探店笔记
   *     description: 创建新的探店笔记（需要登录）
   *     tags:
   *       - Waisik - 探店笔记
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - shopId
   *               - content
   *             properties:
   *               shopId:
   *                 type: string
   *                 description: 店铺ID
   *               content:
   *                 type: string
   *                 description: 笔记内容
   *               images:
   *                 type: array
   *                 items:
   *                   type: string
   *                 description: 图片URL列表
   *               rating:
   *                 type: number
   *                 description: 评分（1-5）
   *     responses:
   *       201:
   *         description: 创建成功
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 code:
   *                   type: number
   *                   example: 0
   *                 message:
   *                   type: string
   *                   example: "创建探店笔记成功"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  createExploreRecord = async (req: Request, res: Response) => {
    const dto = Validator.validate(CreateExploreRecordSchema, req.body);
    const userId = req.user!.userId;

    const result = await this.exploreRecordService.createExploreRecord(dto, userId);

    successResponse(res, result, '创建探店笔记成功', 201);
  };

  /**
   * @swagger
   * /v1/waisik/explore-records/{id}:
   *   put:
   *     summary: 更新探店笔记
   *     description: 更新探店笔记信息（需要登录）
   *     tags:
   *       - Waisik - 探店笔记
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 笔记ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               content:
   *                 type: string
   *               images:
   *                 type: array
   *                 items:
   *                   type: string
   *               rating:
   *                 type: number
   *     responses:
   *       200:
   *         description: 更新成功
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 code:
   *                   type: number
   *                   example: 0
   *                 message:
   *                   type: string
   *                   example: "更新探店笔记成功"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   *       404:
   *         description: 笔记不存在
   */
  updateExploreRecord = async (req: Request, res: Response) => {
    const { id } = req.params;
    const dto = Validator.validate(UpdateExploreRecordSchema, req.body);
    const userId = req.user!.userId;

    const result = await this.exploreRecordService.updateExploreRecord(String(id), dto, userId);

    successResponse(res, result, '更新探店笔记成功');
  };

  /**
   * @swagger
   * /v1/waisik/explore-records/{id}:
   *   delete:
   *     summary: 删除探店笔记
   *     description: 删除指定探店笔记（需要登录）
   *     tags:
   *       - Waisik - 探店笔记
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 笔记ID
   *     responses:
   *       200:
   *         description: 删除成功
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 code:
   *                   type: number
   *                   example: 0
   *                 message:
   *                   type: string
   *                   example: "删除探店笔记成功"
   *                 data:
   *                   type: null
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   *       404:
   *         description: 笔记不存在
   */
  deleteExploreRecord = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.userId;

    await this.exploreRecordService.deleteExploreRecord(String(id), userId);

    successResponse(res, null, '删除探店笔记成功');
  };
}
