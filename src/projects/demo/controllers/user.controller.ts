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
   * @swagger
   * /v1/demo/users:
   *   post:
   *     summary: 创建用户
   *     description: 创建新用户（需要登录）
   *     tags:
   *       - Demo - 用户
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
   *               - email
   *             properties:
   *               name:
   *                 type: string
   *                 description: 用户名
   *               email:
   *                 type: string
   *                 description: 邮箱
   *               age:
   *                 type: number
   *                 description: 年龄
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
   *                   example: "User created successfully"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  createUser: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const data = validateRequest(createUserSchema, req.body);
    const user = await userService.createUser(data);
    successResponse(res, user, 'User created successfully', 201);
  });

  /**
   * @swagger
   * /v1/demo/users:
   *   get:
   *     summary: 获取用户列表
   *     description: 分页获取用户列表（需要登录）
   *     tags:
   *       - Demo - 用户
   *     security:
   *       - bearerAuth: []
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
   *         name: name
   *         schema:
   *           type: string
   *         description: 用户名搜索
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
   *                   example: "Users retrieved successfully"
   *                 data:
   *                   type: array
   *                   items:
   *                     type: object
   *                 pagination:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  getUsers: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const query = validateRequest(getUserQuerySchema, req.query);
    const result = await userService.getUsers(query);
    successResponse(res, result.data, 'Users retrieved successfully', 200, result.pagination);
  });

  /**
   * @swagger
   * /v1/demo/users/{id}:
   *   get:
   *     summary: 获取单个用户
   *     description: 根据ID获取用户详情（需要登录）
   *     tags:
   *       - Demo - 用户
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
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
   *                   example: "User retrieved successfully"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   *       404:
   *         description: 用户不存在
   */
  getUserById: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const user = await userService.getUserById(id);
    successResponse(res, user, 'User retrieved successfully');
  });

  /**
   * @swagger
   * /v1/demo/users/{id}:
   *   put:
   *     summary: 更新用户
   *     description: 根据ID更新用户信息（需要登录）
   *     tags:
   *       - Demo - 用户
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 用户ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               name:
   *                 type: string
   *                 description: 用户名
   *               email:
   *                 type: string
   *                 description: 邮箱
   *               age:
   *                 type: number
   *                 description: 年龄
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
   *                   example: "User updated successfully"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   *       404:
   *         description: 用户不存在
   */
  updateUser: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const data = validateRequest(updateUserSchema, req.body);
    const user = await userService.updateUser(id, data);
    successResponse(res, user, 'User updated successfully');
  });

  /**
   * @swagger
   * /v1/demo/users/{id}:
   *   delete:
   *     summary: 删除用户
   *     description: 根据ID删除用户（需要登录）
   *     tags:
   *       - Demo - 用户
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 用户ID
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
   *                   example: "User deleted successfully"
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   *       404:
   *         description: 用户不存在
   */
  deleteUser: RequestHandler = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    await userService.deleteUser(id);
    successResponse(res, null, 'User deleted successfully');
  });
}

export const userController = new UserController();
