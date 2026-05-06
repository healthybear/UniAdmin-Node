/**
 * 设备管理路由
 *
 * 定义设备管理相关的 API 路由
 * 包括获取设备列表、踢出设备等接口
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Router } from 'express';
import { asyncHandler } from '../shared/utils/asyncHandler';
import { authenticate } from '../shared/middlewares/auth';
import { extractDeviceInfo } from '../shared/middlewares/auth';
import {
  getDevices,
  removeDevice,
  removeOtherDevices,
} from '../controllers/device.controller';

const router: Router = Router();

// 所有设备管理路由都需要认证和设备信息
router.use(authenticate);
router.use(extractDeviceInfo);

/**
 * @route   GET /api/devices
 * @desc    获取当前用户的所有登录设备
 * @access  Private
 */
router.get('/', asyncHandler(getDevices));

/**
 * @route   DELETE /api/devices/:deviceId
 * @desc    踢出指定设备
 * @access  Private
 */
router.delete('/:deviceId', asyncHandler(removeDevice));

/**
 * @route   DELETE /api/devices
 * @desc    踢出所有其他设备（保留当前设备）
 * @access  Private
 */
router.delete('/', asyncHandler(removeOtherDevices));

export default router;
