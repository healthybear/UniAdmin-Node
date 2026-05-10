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
   * 获取探店笔记列表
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
   * 获取探店笔记详情
   */
  getExploreRecordDetail = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.userId;

    const result = await this.exploreRecordService.getExploreRecordDetail(String(id), userId);

    successResponse(res, result, '获取探店笔记详情成功');
  };

  /**
   * 创建探店笔记
   */
  createExploreRecord = async (req: Request, res: Response) => {
    const dto = Validator.validate(CreateExploreRecordSchema, req.body);
    const userId = req.user!.userId;

    const result = await this.exploreRecordService.createExploreRecord(dto, userId);

    successResponse(res, result, '创建探店笔记成功', 201);
  };

  /**
   * 更新探店笔记
   */
  updateExploreRecord = async (req: Request, res: Response) => {
    const { id } = req.params;
    const dto = Validator.validate(UpdateExploreRecordSchema, req.body);
    const userId = req.user!.userId;

    const result = await this.exploreRecordService.updateExploreRecord(String(id), dto, userId);

    successResponse(res, result, '更新探店笔记成功');
  };

  /**
   * 删除探店笔记
   */
  deleteExploreRecord = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.userId;

    await this.exploreRecordService.deleteExploreRecord(String(id), userId);

    successResponse(res, null, '删除探店笔记成功');
  };
}
