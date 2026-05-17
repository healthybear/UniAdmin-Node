/**
 * 认证控制器
 *
 * 处理用户认证相关的业务逻辑
 * 包括手机号登录、微信登录、Token 刷新、登出等功能
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Request, Response } from 'express';
import { databaseManager } from '../shared/database';
import { getUserModel } from '../shared/models/User';
import { smsService } from '../shared/auth/services/sms.service';
import { wechatService } from '../shared/auth/services/wechat.service';
import { jwtService } from '../shared/auth/services/jwt.service';
import { Validator } from '../shared/utils/validator';
import { successResponse } from '../shared/utils/response';
import { BusinessError } from '../shared/errors/BusinessError';
import { ERROR_CODES } from '../shared/constants/errorCodes';
import { logger } from '../shared/utils/logger';
import { mapDeviceType } from '../shared/utils/device-type-mapper';
import {
  sendCodeSchema,
  phoneLoginSchema,
  wechatLoginSchema,
  refreshTokenSchema,
  SendCodeDto,
  PhoneLoginDto,
  WechatLoginDto,
  RefreshTokenDto,
} from '../shared/auth/types/auth-dto.types';
import { GlobalRole, AccountStatus } from '../shared/types/auth.types';

/**
 * @swagger
 * /auth/send-code:
 *   post:
 *     summary: 发送验证码
 *     description: 向指定手机号发送验证码（开发环境使用日期作为验证码 YYMMDD）
 *     tags:
 *       - 认证
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - purpose
 *             properties:
 *               phone:
 *                 type: string
 *                 pattern: '^1[3-9]\d{9}$'
 *                 description: 手机号（1开头的11位数字）
 *                 example: "13800138000"
 *               purpose:
 *                 type: string
 *                 enum: [login, register, reset_password, bind_phone, unbind_phone, change_phone]
 *                 description: 验证码用途
 *                 example: "login"
 *     responses:
 *       200:
 *         description: 验证码发送成功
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
 *                   example: "验证码已发送"
 *                 data:
 *                   type: null
 *                 timestamp:
 *                   type: number
 *       400:
 *         description: 参数验证失败
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const sendVerificationCode = async (req: Request, res: Response) => {
  const { phone } = Validator.validate(sendCodeSchema, req.body) as SendCodeDto;

  await smsService.sendVerificationCode(phone);

  successResponse(res, null, '验证码已发送');
};

/**
 * @swagger
 * /auth/login/phone:
 *   post:
 *     summary: 手机号登录
 *     description: 使用手机号和验证码登录（登录即注册，首次登录自动创建账号）
 *     tags:
 *       - 认证
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - code
 *               - projectName
 *             properties:
 *               phone:
 *                 type: string
 *                 pattern: '^1[3-9]\d{9}$'
 *                 description: 手机号（1开头的11位数字）
 *                 example: "13800138000"
 *               code:
 *                 type: string
 *                 minLength: 6
 *                 maxLength: 6
 *                 description: 验证码（6位数字，开发环境使用当前日期 YYMMDD）
 *                 example: "260517"
 *               projectName:
 *                 type: string
 *                 description: 项目名称
 *                 example: "waisik"
 *     responses:
 *       200:
 *         description: 登录成功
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
 *                   example: "登录成功"
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                       description: 访问令牌
 *                     refreshToken:
 *                       type: string
 *                       description: 刷新令牌
 *                     expiresIn:
 *                       type: number
 *                       description: 过期时间（秒）
 *                       example: 86400
 *                     user:
 *                       type: object
 *                       description: 用户信息
 *                 timestamp:
 *                   type: number
 *       400:
 *         description: 参数验证失败
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: 验证码错误或已过期
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const loginByPhone = async (req: Request, res: Response) => {
  const { phone, code, projectName } = Validator.validate(phoneLoginSchema, req.body) as PhoneLoginDto;
  const deviceInfo = req.deviceInfo!;

  // 验证验证码
  await smsService.verifyCode(phone, code);

  // 获取项目数据库连接
  const connection = databaseManager.getConnection(projectName);
  if (!connection) {
    throw new BusinessError({ code: ERROR_CODES.DATABASE_ERROR, message: `项目 ${projectName} 数据库连接不存在` });
  }

  const User = getUserModel(connection);

  // 查找或创建用户
  let user = await User.findByPhone(phone);

  if (!user) {
    // 创建新用户
    user = await User.create({
      phone,
      globalRole: GlobalRole.USER,
      status: AccountStatus.ACTIVE,
      devices: [],
    });
    logger.info(`New user created: ${user._id}`);
  }

  // 检查用户状态
  if (user.status === AccountStatus.BANNED) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_USER_BANNED, message: '账号已被封禁' });
  }

  // 添加设备信息
  await user.addDevice({
    deviceId: deviceInfo.deviceId,
    deviceType: mapDeviceType(deviceInfo.deviceType),
    deviceName: deviceInfo.userAgent,
    lastLoginAt: new Date(),
    lastLoginIp: deviceInfo.ip,
  });

  // 更新最后登录信息
  await user.updateLastLogin(deviceInfo.ip);

  // 生成 token
  const projectRoles = Object.fromEntries(user.projectRoles);
  const tokens = await jwtService.generateTokenPair(
    user._id.toString(),
    user.globalRole,
    projectRoles,
    {
      platform: deviceInfo.deviceType as any,
      deviceId: deviceInfo.deviceId,
      deviceName: deviceInfo.userAgent,
    },
    projectName
  );

  logger.info(`User logged in: ${user._id}`);

  successResponse(res, {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresIn: tokens.expiresIn,
    user: {
      id: user._id.toString(),
      phone: user.phone,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      globalRole: user.globalRole,
      projectRoles,
      status: user.status,
    },
  }, '登录成功');
};

/**
 * @swagger
 * /auth/login/wechat:
 *   post:
 *     summary: 微信小程序登录
 *     description: 使用微信授权码登录（登录即注册）
 *     tags:
 *       - 认证
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - projectName
 *             properties:
 *               code:
 *                 type: string
 *                 description: 微信授权码
 *                 example: "081234abcd"
 *               projectName:
 *                 type: string
 *                 description: 项目名称
 *                 example: "waisik"
 *     responses:
 *       200:
 *         description: 登录成功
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
 *                   example: "登录成功"
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                     refreshToken:
 *                       type: string
 *                     expiresIn:
 *                       type: number
 *                     user:
 *                       type: object
 *                 timestamp:
 *                   type: number
 */
export const loginByWechat = async (req: Request, res: Response) => {
  const { code, projectName } = Validator.validate(wechatLoginSchema, req.body) as WechatLoginDto;
  const deviceInfo = req.deviceInfo!;

  // 微信登录
  const wechatResult = await wechatService.login(code);

  // 获取项目数据库连接
  const connection = databaseManager.getConnection(projectName);
  if (!connection) {
    throw new BusinessError({ code: ERROR_CODES.DATABASE_ERROR, message: `项目 ${projectName} 数据库连接不存在` });
  }

  const User = getUserModel(connection);

  // 查找或创建用户
  let user = await User.findByWechatOpenid(wechatResult.openid);

  if (!user) {
    // 创建新用户
    user = await User.create({
      wechat: {
        openid: wechatResult.openid,
        unionid: wechatResult.unionid,
      },
      globalRole: GlobalRole.USER,
      status: AccountStatus.ACTIVE,
      devices: [],
    });
    logger.info(`New wechat user created: ${user._id}`);
  } else {
    // 更新 unionid（如果有）
    if (wechatResult.unionid && !user.wechat?.unionid) {
      user.wechat = {
        ...user.wechat,
        openid: wechatResult.openid,
        unionid: wechatResult.unionid,
      };
      await user.save();
    }
  }

  // 检查用户状态
  if (user.status === AccountStatus.BANNED) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_USER_BANNED, message: '账号已被封禁' });
  }

  // 添加设备信息
  await user.addDevice({
    deviceId: deviceInfo.deviceId,
    deviceType: mapDeviceType(deviceInfo.deviceType),
    deviceName: deviceInfo.userAgent,
    lastLoginAt: new Date(),
    lastLoginIp: deviceInfo.ip,
  });

  // 更新最后登录信息
  await user.updateLastLogin(deviceInfo.ip);

  // 生成 token
  const projectRoles = Object.fromEntries(user.projectRoles);
  const tokens = await jwtService.generateTokenPair(
    user._id.toString(),
    user.globalRole,
    projectRoles,
    {
      platform: deviceInfo.deviceType as any,
      deviceId: deviceInfo.deviceId,
      deviceName: deviceInfo.userAgent,
    },
    projectName
  );

  logger.info(`Wechat user logged in: ${user._id}`);

  successResponse(res, {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresIn: tokens.expiresIn,
    user: {
      id: user._id.toString(),
      wechatOpenid: user.wechat?.openid,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      globalRole: user.globalRole,
      projectRoles,
      status: user.status,
    },
  }, '登录成功');
};

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: 刷新访问令牌
 *     description: 使用 refreshToken 获取新的 accessToken
 *     tags:
 *       - 认证
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: 刷新令牌
 *     responses:
 *       200:
 *         description: Token 刷新成功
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
 *                   example: "Token 刷新成功"
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                     refreshToken:
 *                       type: string
 *                     expiresIn:
 *                       type: number
 *                 timestamp:
 *                   type: number
 *       401:
 *         description: Token 无效或已过期
 */
export const refreshToken = async (req: Request, res: Response) => {
  const { refreshToken } = Validator.validate(refreshTokenSchema, req.body) as RefreshTokenDto;
  const deviceInfo = req.deviceInfo!;

  // 从 Redis 中查找 refreshToken 对应的用户信息和项目名
  const tokenData = await jwtService.findRefreshTokenData(refreshToken);
  if (!tokenData) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_TOKEN_INVALID, message: 'Refresh token 无效或已过期' });
  }

  const { userId, projectName } = tokenData;

  // 验证设备 ID 是否匹配
  if (tokenData.deviceInfo.deviceId !== deviceInfo.deviceId) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_TOKEN_INVALID, message: '设备信息不匹配' });
  }

  // 使用正确的项目数据库连接
  const connection = databaseManager.getConnection(projectName);
  if (!connection) {
    throw new BusinessError({ code: ERROR_CODES.DATABASE_ERROR, message: '数据库连接不存在' });
  }

  const User = getUserModel(connection);
  const user = await User.findById(userId);

  if (!user) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_USER_NOT_FOUND, message: '用户不存在' });
  }

  if (user.status === AccountStatus.BANNED) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_USER_BANNED, message: '账号已被封禁' });
  }

  // 更新 refresh token 最后使用时间
  await jwtService.updateRefreshTokenLastUsed(userId, deviceInfo.deviceId);

  // 生成新的 token pair（延长 refreshToken 生命周期）
  const projectRoles = Object.fromEntries(user.projectRoles);
  const tokens = await jwtService.generateTokenPair(
    user._id.toString(),
    user.globalRole,
    projectRoles,
    {
      platform: mapDeviceType(deviceInfo.deviceType),
      deviceId: deviceInfo.deviceId,
      deviceName: deviceInfo.userAgent,
    },
    projectName
  );

  successResponse(res, {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresIn: tokens.expiresIn,
  }, 'Token 刷新成功');
};

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: 用户登出
 *     description: 撤销当前设备的 refreshToken
 *     tags:
 *       - 认证
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: 登出成功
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
 *                   example: "登出成功"
 *                 data:
 *                   type: null
 *                 timestamp:
 *                   type: number
 *       401:
 *         description: 未授权
 */
export const logout = async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const deviceInfo = req.deviceInfo!;

  // 撤销 refresh token
  await jwtService.revokeRefreshToken(userId, deviceInfo.deviceId);

  logger.info(`User logged out: ${userId}`);

  successResponse(res, null, '登出成功');
};

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: 获取当前用户信息
 *     description: 获取已登录用户的详细信息
 *     tags:
 *       - 认证
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-project-name
 *         schema:
 *           type: string
 *         description: 项目名称（可选）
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
 *                   example: "获取成功"
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     phone:
 *                       type: string
 *                     nickname:
 *                       type: string
 *                     avatarUrl:
 *                       type: string
 *                     globalRole:
 *                       type: string
 *                     projectRoles:
 *                       type: object
 *                     status:
 *                       type: string
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                 timestamp:
 *                   type: number
 *       401:
 *         description: 未授权
 */
export const getCurrentUser = async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const projectRoles = req.user!.projectRoles;

  // 确定要使用的项目名称
  let projectName: string;

  // 从 header 中获取项目名称
  const requestedProject = req.headers['x-project-name'] as string;

  if (requestedProject) {
    // 验证用户是否有该项目的权限
    if (!projectRoles[requestedProject]) {
      throw new BusinessError({
        code: ERROR_CODES.AUTH_FORBIDDEN,
        message: `您没有访问项目 ${requestedProject} 的权限`
      });
    }
    projectName = requestedProject;
  } else {
    // 如果没有指定项目，使用用户的第一个项目
    const projects = Object.keys(projectRoles);
    if (projects.length === 0) {
      throw new BusinessError({
        code: ERROR_CODES.AUTH_FORBIDDEN,
        message: '您没有任何项目权限'
      });
    }
    projectName = projects[0];
  }

  // 获取项目数据库连接
  const connection = databaseManager.getConnection(projectName);
  if (!connection) {
    throw new BusinessError({ code: ERROR_CODES.DATABASE_ERROR, message: `项目 ${projectName} 数据库连接不存在` });
  }

  const User = getUserModel(connection);
  const user = await User.findById(userId);

  if (!user) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_USER_NOT_FOUND, message: '用户不存在' });
  }

  const userProjectRoles = Object.fromEntries(user.projectRoles);

  successResponse(res, {
    id: user._id.toString(),
    phone: user.phone,
    wechatOpenid: user.wechat?.openid,
    nickname: user.nickname,
    avatarUrl: user.avatarUrl,
    globalRole: user.globalRole,
    projectRoles: userProjectRoles,
    currentProject: projectName,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  });
};
