/**
 * Demo 项目用户控制器
 *
 * 处理用户相关的 HTTP 请求
 * 包括用户的增删改查接口
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Request, Response, RequestHandler } from 'express';
import { userService } from '../services/user.service';
import { createUserSchema, updateUserSchema, getUserQuerySchema } from '../types/user.types';
import { validateRequest } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';
import { asyncHandler } from '../../../shared/utils/asyncHandler';

export class UserController {
  /**
   * 创建用户
   */
  createUser: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const data = validateRequest(createUserSchema, req.body);
    const user = await userService.createUser(data);
    successResponse(res, user, 'User created successfully', 201);
  });

  /**
   * 获取用户列表
   */
  getUsers: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const query = validateRequest(getUserQuerySchema, req.query);
    const result = await userService.getUsers(query);
    successResponse(res, result.data, 'Users retrieved successfully', 200, result.pagination);
  });

  /**
   * 获取单个用户
   */
  getUserById: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const user = await userService.getUserById(id);
    successResponse(res, user, 'User retrieved successfully');
  });

  /**
   * 更新用户
   */
  updateUser: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const data = validateRequest(updateUserSchema, req.body);
    const user = await userService.updateUser(id, data);
    successResponse(res, user, 'User updated successfully');
  });

  /**
   * 删除用户
   */
  deleteUser: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    await userService.deleteUser(id);
    successResponse(res, null, 'User deleted successfully');
  });
}

export const userController = new UserController();
