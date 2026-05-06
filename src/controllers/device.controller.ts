/**
 * 设备管理控制器
 *
 * 处理用户设备管理相关的业务逻辑
 * 包括获取设备列表、踢出设备等功能
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Request, Response } from 'express';
import { jwtService } from '../shared/auth/services/jwt.service';
import { successResponse } from '../shared/utils/response';
import { BusinessError } from '../shared/errors/BusinessError';
import { ERROR_CODES } from '../shared/constants/errorCodes';
import { logger } from '../shared/utils/logger';

/**
 * 获取当前用户的所有登录设备
 * GET /api/devices
 */
export const getDevices = async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const currentDeviceId = req.user!.deviceId;

  // 获取所有设备
  const devices = await jwtService.getUserDevices(userId);

  // 格式化设备信息
  const formattedDevices = devices.map((device) => ({
    deviceId: device.deviceInfo.deviceId,
    platform: device.deviceInfo.platform,
    deviceName: device.deviceInfo.deviceName,
    appVersion: device.deviceInfo.appVersion,
    userAgent: device.deviceInfo.userAgent,
    createdAt: new Date(device.createdAt).toISOString(),
    lastUsedAt: new Date(device.lastUsedAt).toISOString(),
    isCurrent: device.deviceInfo.deviceId === currentDeviceId,
  }));

  successResponse(
    res,
    {
      devices: formattedDevices,
      total: formattedDevices.length,
    },
    '获取设备列表成功'
  );
};

/**
 * 踢出指定设备
 * DELETE /api/devices/:deviceId
 */
export const removeDevice = async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const currentDeviceId = req.user!.deviceId;
  const targetDeviceId = req.params.deviceId as string;

  // 不能踢出当前设备
  if (targetDeviceId === currentDeviceId) {
    throw new BusinessError({
      code: ERROR_CODES.INVALID_REQUEST,
      message: '不能踢出当前设备，请使用登出功能',
    });
  }

  // 验证设备是否存在
  const deviceExists = await jwtService.deviceExists(userId, targetDeviceId);

  if (!deviceExists) {
    throw new BusinessError({
      code: ERROR_CODES.DEVICE_NOT_FOUND,
      message: '设备不存在',
    });
  }

  // 踢出设备
  await jwtService.revokeRefreshToken(userId, targetDeviceId);

  logger.info(`Device removed: user=${userId}, device=${targetDeviceId}`);

  successResponse(res, null, '设备已移除');
};

/**
 * 踢出所有其他设备（保留当前设备）
 * DELETE /api/devices
 */
export const removeOtherDevices = async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const currentDeviceId = req.user!.deviceId;

  // 获取所有设备
  const devices = await jwtService.getUserDevices(userId);

  // 踢出除当前设备外的所有设备
  let removedCount = 0;
  for (const device of devices) {
    if (device.deviceInfo.deviceId !== currentDeviceId) {
      await jwtService.revokeRefreshToken(userId, device.deviceInfo.deviceId);
      removedCount++;
    }
  }

  logger.info(`Other devices removed: user=${userId}, count=${removedCount}`);

  successResponse(
    res,
    {
      removedCount,
    },
    `已移除 ${removedCount} 个设备`
  );
};
