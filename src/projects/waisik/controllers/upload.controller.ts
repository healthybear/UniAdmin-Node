/**
 * 上传控制器
 *
 * 处理图片上传相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { UploadService } from '../services/upload.service';
import { successResponse } from '../../../shared/utils/response';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';

/**
 * 上传控制器类
 */
export class UploadController {
  private uploadService: UploadService;

  constructor() {
    this.uploadService = new UploadService();
  }

  /**
   * @swagger
   * /v1/waisik/upload/image:
   *   post:
   *     summary: 上传单张图片
   *     description: 上传单张图片文件（需要登录）
   *     tags:
   *       - Waisik - 上传
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         multipart/form-data:
   *           schema:
   *             type: object
   *             required:
   *               - file
   *             properties:
   *               file:
   *                 type: string
   *                 format: binary
   *                 description: 图片文件
   *     responses:
   *       201:
   *         description: 上传成功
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
   *                   example: "上传成功"
   *                 data:
   *                   type: object
   *                   properties:
   *                     url:
   *                       type: string
   *                       description: 图片URL
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  uploadImage = async (req: Request, res: Response) => {
    const file = (req as any).file as any;

    if (!file) {
      throw new BusinessError({
        code: ERROR_CODES.INVALID_PARAMETER,
        message: '请上传图片文件',
      });
    }

    const url = await this.uploadService.uploadImage(file);

    successResponse(res, { url }, '上传成功', 201);
  };

  /**
   * @swagger
   * /v1/waisik/upload/images:
   *   post:
   *     summary: 上传多张图片
   *     description: 批量上传图片文件（需要登录）
   *     tags:
   *       - Waisik - 上传
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         multipart/form-data:
   *           schema:
   *             type: object
   *             required:
   *               - files
   *             properties:
   *               files:
   *                 type: array
   *                 items:
   *                   type: string
   *                   format: binary
   *                 description: 图片文件列表
   *     responses:
   *       201:
   *         description: 上传成功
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
   *                   example: "上传成功"
   *                 data:
   *                   type: object
   *                   properties:
   *                     urls:
   *                       type: array
   *                       items:
   *                         type: string
   *                       description: 图片URL列表
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  uploadImages = async (req: Request, res: Response) => {
    const files = (req as any).files as any[];

    if (!files || files.length === 0) {
      throw new BusinessError({
        code: ERROR_CODES.INVALID_PARAMETER,
        message: '请上传图片文件',
      });
    }

    const urls = await this.uploadService.uploadImages(files);

    successResponse(res, { urls }, '上传成功', 201);
  };
}
