/**
 * 分类控制器
 *
 * 处理分类相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { getCategoryModel } from '../models/Category';
import { successResponse } from '../../../shared/utils/response';

/**
 * 分类控制器类
 */
export class CategoryController {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * @swagger
   * /v1/waisik/categories:
   *   get:
   *     summary: 获取分类列表
   *     description: 获取所有激活状态的分类
   *     tags:
   *       - Waisik - 分类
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
   *                   example: "获取分类列表成功"
   *                 data:
   *                   type: array
   *                   items:
   *                     type: object
   *                 timestamp:
   *                   type: number
   */
  getCategoryList = async (_req: Request, res: Response) => {
    const CategoryModel = getCategoryModel(this.connection);
    const categories = await CategoryModel.findActive();

    successResponse(res, categories, '获取分类列表成功');
  };
}
