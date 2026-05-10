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
   * 获取店铺列表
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
   * 获取店铺详情
   */
  getShopDetail = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.userId;

    const result = await this.shopService.getShopDetail(String(id), userId);

    successResponse(res, result, '获取店铺详情成功');
  };

  /**
   * 创建店铺
   */
  createShop = async (req: Request, res: Response) => {
    const dto = Validator.validate(CreateShopSchema, req.body);
    const userId = req.user!.userId;

    const result = await this.shopService.createShop(dto, userId);

    successResponse(res, result, '创建店铺成功', 201);
  };

  /**
   * 更新店铺
   */
  updateShop = async (req: Request, res: Response) => {
    const { id } = req.params;
    const dto = Validator.validate(UpdateShopSchema, req.body);
    const userId = req.user!.userId;

    const result = await this.shopService.updateShop(String(id), dto, userId);

    successResponse(res, result, '更新店铺成功');
  };

  /**
   * 删除店铺
   */
  deleteShop = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.userId;

    await this.shopService.deleteShop(String(id), userId);

    successResponse(res, null, '删除店铺成功');
  };
}
