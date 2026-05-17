/**
 * 图片上传服务
 *
 * 提供图片上传功能，支持本地存储，预留 OSS 接口
 */

import path from 'path';
import fs from 'fs/promises';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import config from '../project.config';

/**
 * 图片上传服务类
 */
export class UploadService {
  /**
   * 保存上传的图片
   * @param file - 上传的文件对象
   * @returns 图片 URL
   */
  async uploadImage(file: any): Promise<string> {
    const uploadConfig = config.custom?.upload;
    if (!uploadConfig) {
      throw new Error('Upload configuration not found');
    }

    // 验证文件类型
    if (!uploadConfig.allowedFormats.includes(file.mimetype)) {
      throw new BusinessError({
        code: ERROR_CODES.INVALID_PARAMETER,
        message: '不支持的图片格式，仅支持 jpg、png、webp',
      });
    }

    // 验证文件大小
    if (file.size > uploadConfig.maxSize) {
      throw new BusinessError({
        code: ERROR_CODES.INVALID_PARAMETER,
        message: '图片大小不能超过 5MB',
      });
    }

    // 生成文件名（时间戳 + 随机数 + 原扩展名）
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const ext = path.extname(file.originalname);
    const filename = `${timestamp}_${random}${ext}`;

    // 构建保存路径
    const uploadDir = path.join(process.cwd(), uploadConfig.localPath);
    const filePath = path.join(uploadDir, filename);

    // 确保上传目录存在
    await fs.mkdir(uploadDir, { recursive: true });

    // 保存文件
    await fs.writeFile(filePath, file.buffer);

    // 返回访问 URL（相对路径）
    const url = `/uploads/waisik/${filename}`;
    return url;
  }

  /**
   * 删除图片
   * @param url - 图片 URL
   */
  async deleteImage(url: string): Promise<void> {
    const uploadConfig = config.custom?.upload;
    if (!uploadConfig) {
      throw new Error('Upload configuration not found');
    }

    // 从 URL 提取文件名
    const filename = path.basename(url);
    const filePath = path.join(process.cwd(), uploadConfig.localPath, filename);

    try {
      await fs.unlink(filePath);
    } catch (error) {
      // 文件不存在时忽略错误
      if ((error as any).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  /**
   * 批量上传图片
   * @param files - 上传的文件数组
   * @returns 图片 URL 数组
   */
  async uploadImages(files: any[]): Promise<string[]> {
    const urls: string[] = [];

    for (const file of files) {
      const url = await this.uploadImage(file);
      urls.push(url);
    }

    return urls;
  }

  // ============ 预留 OSS 接口 ============

  /**
   * 上传到 OSS（预留接口）
   * @param _file - 上传的文件对象
   * @returns 图片 URL
   */
  async uploadToOSS(_file: any): Promise<string> {
    // TODO: 实现 OSS 上传逻辑
    throw new Error('OSS 上传功能尚未实现');
  }

  /**
   * 从 OSS 删除（预留接口）
   * @param _url - 图片 URL
   */
  async deleteFromOSS(_url: string): Promise<void> {
    // TODO: 实现 OSS 删除逻辑
    throw new Error('OSS 删除功能尚未实现');
  }
}
