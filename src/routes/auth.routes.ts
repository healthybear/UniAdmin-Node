/**
 * 认证路由
 *
 * 定义用户认证相关的 API 路由
 * 包括发送验证码、手机号登录、微信登录、Token 刷新、登出等接口
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Router } from 'express';
import { asyncHandler } from '../shared/utils/asyncHandler';
import { extractDeviceInfo } from '../shared/middlewares/auth';
import {
  sendVerificationCode,
  loginByPhone,
  loginByWechat,
  refreshToken,
  logout,
  getCurrentUser,
} from '../controllers/auth.controller';
import { authenticate } from '../shared/middlewares/auth';

const router: Router = Router();

// 所有认证路由都需要提取设备信息
router.use(extractDeviceInfo);

/**
 * @route   POST /api/auth/send-code
 * @desc    发送验证码
 * @access  Public
 */
router.post('/send-code', asyncHandler(sendVerificationCode));

/**
 * @route   POST /api/auth/login/phone
 * @desc    手机号登录
 * @access  Public
 */
router.post('/login/phone', asyncHandler(loginByPhone));

/**
 * @route   POST /api/auth/login/wechat
 * @desc    微信登录
 * @access  Public
 */
router.post('/login/wechat', asyncHandler(loginByWechat));

/**
 * @route   POST /api/auth/refresh
 * @desc    刷新 token
 * @access  Public
 */
router.post('/refresh', asyncHandler(refreshToken));

/**
 * @route   POST /api/auth/logout
 * @desc    登出
 * @access  Private
 */
router.post('/logout', authenticate, asyncHandler(logout));

/**
 * @route   GET /api/auth/me
 * @desc    获取当前用户信息
 * @access  Private
 */
router.get('/me', authenticate, asyncHandler(getCurrentUser));

export default router;
