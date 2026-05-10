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
   * 上传单张图片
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
   * 上传多张图片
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
