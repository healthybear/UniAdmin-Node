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
   * 获取分类列表
   */
  getCategoryList = async (_req: Request, res: Response) => {
    const CategoryModel = getCategoryModel(this.connection);
    const categories = await CategoryModel.findActive();

    successResponse(res, categories, '获取分类列表成功');
  };
}
