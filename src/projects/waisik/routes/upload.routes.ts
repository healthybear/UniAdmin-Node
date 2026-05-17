/**
 * 上传路由
 *
 * 定义图片上传相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { logger } from '../../../shared/utils/logger';
import { UploadController } from '../controllers/upload.controller';
import config from '../project.config';

// 动态导入 multer
let multer: any;
try {
  multer = require('multer');
} catch (e) {
  logger.warn('multer not installed, upload routes will not work');
}

/**
 * 创建上传路由
 * @param connection - 数据库连接
 */
export function createUploadRoutes(_connection: Connection): Router {
  const router = Router();
  const uploadController = new UploadController();

  // 在函数内部配置 multer，避免模块加载时访问 config
  const uploadConfig = config.custom?.upload;
  const upload = multer && uploadConfig ? multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: uploadConfig.maxSize,
    },
    fileFilter: (_req: any, file: any, cb: any) => {
      if (uploadConfig.allowedFormats.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('不支持的图片格式'));
      }
    },
  }) : null;

  if (!upload) {
    return router;
  }

  /**
   * @route   POST /api/v1/waisik/upload/image
   * @desc    上传单张图片
   * @access  Private
   */
  router.post(
    '/image',
    authenticate,
    upload.single('image'),
    asyncHandler(uploadController.uploadImage)
  );

  /**
   * @route   POST /api/v1/waisik/upload/images
   * @desc    上传多张图片
   * @access  Private
   */
  router.post(
    '/images',
    authenticate,
    upload.array('images', 9),
    asyncHandler(uploadController.uploadImages)
  );

  return router;
}
