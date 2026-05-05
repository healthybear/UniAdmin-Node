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
 * 发送验证码
 */
export const sendVerificationCode = async (req: Request, res: Response) => {
  const { phone } = Validator.validate(sendCodeSchema, req.body) as SendCodeDto;

  await smsService.sendVerificationCode(phone);

  successResponse(res, null, '验证码已发送');
};

/**
 * 手机号登录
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
    deviceType: deviceInfo.deviceType as any,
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
    }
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
 * 微信登录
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
    deviceType: deviceInfo.deviceType as any,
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
    }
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
 * 刷新 token
 */
export const refreshToken = async (req: Request, res: Response) => {
  const { refreshToken } = Validator.validate(refreshTokenSchema, req.body) as RefreshTokenDto;
  const deviceInfo = req.deviceInfo!;

  // 从 refreshToken 中提取 userId（这里需要先验证 refreshToken）
  // 由于 refreshToken 是 UUID，我们需要从 Redis 中查找
  // 这里简化处理，假设客户端会传递 userId
  const userId = req.body.userId;
  if (!userId) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_TOKEN_INVALID, message: '缺少用户ID' });
  }

  // 验证 refresh token
  const tokenData = await jwtService.verifyRefreshToken(refreshToken, userId, deviceInfo.deviceId);
  if (!tokenData) {
    throw new BusinessError({ code: ERROR_CODES.AUTH_TOKEN_INVALID, message: 'Refresh token 无效或已过期' });
  }

  // 获取用户信息（需要从某个项目数据库获取，这里需要改进）
  // 暂时使用 demo 项目
  const connection = databaseManager.getConnection('demo');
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

  // 生成新的 access token
  const projectRoles = Object.fromEntries(user.projectRoles);
  const accessToken = jwtService.generateAccessToken({
    userId: user._id.toString(),
    globalRole: user.globalRole,
    projectRoles,
    deviceId: deviceInfo.deviceId,
  });

  successResponse(res, {
    accessToken,
    expiresIn: 900, // 15 minutes
  }, 'Token 刷新成功');
};

/**
 * 登出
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
 * 获取当前用户信息
 */
export const getCurrentUser = async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const projectName = req.user!.projectName;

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

  const projectRoles = Object.fromEntries(user.projectRoles);

  successResponse(res, {
    id: user._id.toString(),
    phone: user.phone,
    wechatOpenid: user.wechat?.openid,
    nickname: user.nickname,
    avatarUrl: user.avatarUrl,
    globalRole: user.globalRole,
    projectRoles,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  });
};
