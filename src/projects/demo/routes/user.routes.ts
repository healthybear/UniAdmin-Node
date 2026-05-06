/**
 * Demo 项目用户路由
 *
 * 定义用户相关的 API 路由
 * 包括用户的增删改查接口
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Router } from 'express';
import { userController } from '../controllers/user.controller';

const router: Router = Router();

/**
 * @route   POST /api/v1/demo/users
 * @desc    创建用户
 * @access  Public
 */
router.post('/', userController.createUser);

/**
 * @route   GET /api/v1/demo/users
 * @desc    获取用户列表（分页）
 * @access  Public
 */
router.get('/', userController.getUsers);

/**
 * @route   GET /api/v1/demo/users/:id
 * @desc    获取单个用户
 * @access  Public
 */
router.get('/:id', userController.getUserById);

/**
 * @route   PUT /api/v1/demo/users/:id
 * @desc    更新用户
 * @access  Public
 */
router.put('/:id', userController.updateUser);

/**
 * @route   DELETE /api/v1/demo/users/:id
 * @desc    删除用户
 * @access  Public
 */
router.delete('/:id', userController.deleteUser);

export default router;
