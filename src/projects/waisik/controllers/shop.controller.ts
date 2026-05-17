/**
 * 店铺控制器
 *
 * 处理店铺相关的 HTTP 请求
 * 包括列表查询、详情查询、创建、更新、删除等功能
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { ShopService } from '../services/shop.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';
import {
  CreateShopSchema,
  UpdateShopSchema,
  ShopListQuerySchema,
} from '../types/shop.types';

/**
 * 店铺控制器类
 */
export class ShopController {
  private shopService: ShopService;

  constructor(connection: Connection) {
    this.shopService = new ShopService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/shops:
   *   get:
   *     summary: 获取店铺列表
   *     description: 分页查询店铺列表，支持多种筛选条件
   *     tags:
   *       - Waisik - 店铺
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
   *         name: keyword
   *         schema:
   *           type: string
   *         description: 搜索关键词（店铺名称）
   *       - in: query
   *         name: category
   *         schema:
   *           type: string
   *         description: 分类ID
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *           enum: [active, inactive]
   *         description: 店铺状态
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
   *                   example: "获取店铺列表成功"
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
  getShopList = async (req: Request, res: Response) => {
    const query = Validator.validate(ShopListQuerySchema, {
      ...req.query,
    });

    const userId = req.user?.userId;
    const result = await this.shopService.getShopList(query, userId);

    successResponse(res, result, '获取店铺列表成功');
  };

  /**
   * @swagger
   * /v1/waisik/shops/{id}:
   *   get:
   *     summary: 获取店铺详情
   *     description: 根据店铺ID获取详细信息
   *     tags:
   *       - Waisik - 店铺
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺ID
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
   *                   example: "获取店铺详情成功"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       404:
   *         description: 店铺不存在
   */
  getShopDetail = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.userId;

    const result = await this.shopService.getShopDetail(String(id), userId);

    successResponse(res, result, '获取店铺详情成功');
  };

  /**
   * @swagger
   * /v1/waisik/shops:
   *   post:
   *     summary: 创建店铺
   *     description: 创建新的店铺信息（需要登录）
   *     tags:
   *       - Waisik - 店铺
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - name
   *               - address
   *             properties:
   *               name:
   *                 type: string
   *                 description: 店铺名称
   *               address:
   *                 type: string
   *                 description: 店铺地址
   *               category:
   *                 type: string
   *                 description: 分类ID
   *               description:
   *                 type: string
   *                 description: 店铺描述
   *               images:
   *                 type: array
   *                 items:
   *                   type: string
   *                 description: 店铺图片URL列表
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
   *                   example: "创建店铺成功"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  createShop = async (req: Request, res: Response) => {
    const dto = Validator.validate(CreateShopSchema, req.body);
    const userId = req.user!.userId;

    const result = await this.shopService.createShop(dto, userId);

    successResponse(res, result, '创建店铺成功', 201);
  };

  /**
   * @swagger
   * /v1/waisik/shops/{id}:
   *   put:
   *     summary: 更新店铺
   *     description: 更新店铺信息（需要登录）
   *     tags:
   *       - Waisik - 店铺
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               name:
   *                 type: string
   *               address:
   *                 type: string
   *               category:
   *                 type: string
   *               description:
   *                 type: string
   *               images:
   *                 type: array
   *                 items:
   *                   type: string
   *               status:
   *                 type: string
   *                 enum: [active, inactive]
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
   *                   example: "更新店铺成功"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   *       404:
   *         description: 店铺不存在
   */
  updateShop = async (req: Request, res: Response) => {
    const { id } = req.params;
    const dto = Validator.validate(UpdateShopSchema, req.body);
    const userId = req.user!.userId;

    const result = await this.shopService.updateShop(String(id), dto, userId);

    successResponse(res, result, '更新店铺成功');
  };

  /**
   * @swagger
   * /v1/waisik/shops/{id}:
   *   delete:
   *     summary: 删除店铺
   *     description: 删除指定店铺（需要登录）
   *     tags:
   *       - Waisik - 店铺
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺ID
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
   *                   example: "删除店铺成功"
   *                 data:
   *                   type: null
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   *       404:
   *         description: 店铺不存在
   */
  deleteShop = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.userId;

    await this.shopService.deleteShop(String(id), userId);

    successResponse(res, null, '删除店铺成功');
  };
}
