/**
 * 数据验证工具
 *
 * 基于 Zod 实现的数据验证工具，提供统一的验证错误处理
 */

import { z, ZodSchema, ZodError } from 'zod';
import { BusinessError } from '../errors/BusinessError';
import { ERROR_CODES } from '../constants/errorCodes';

/**
 * 验证器类
 * 提供数据验证的静态方法
 */
export class Validator {
  /**
   * 验证数据
   * 使用 Zod Schema 验证数据，验证失败时抛出 BusinessError
   *
   * @param schema - Zod 验证 Schema
   * @param data - 待验证的数据
   * @returns 验证通过的数据
   * @throws {BusinessError} 验证失败时抛出业务错误
   */
  static validate<T>(schema: ZodSchema<T>, data: unknown): T {
    try {
      return schema.parse(data);
    } catch (error) {
      if (error instanceof ZodError) {
        const details = error.issues.map((err: z.ZodIssue) => ({
          path: err.path.join('.'),
          message: err.message,
        }));
        throw new BusinessError({
          code: ERROR_CODES.VALIDATION_ERROR,
          message: '参数验证失败',
          details,
        });
      }
      throw error;
    }
  }

  /**
   * 异步验证数据
   * 提供异步验证接口，实际调用同步验证方法
   *
   * @param schema - Zod 验证 Schema
   * @param data - 待验证的数据
   * @returns Promise 包装的验证结果
   */
  static validateAsync<T>(schema: ZodSchema<T>, data: unknown): Promise<T> {
    return Promise.resolve(this.validate(schema, data));
  }
}

/**
 * 验证请求数据的便捷函数
 *
 * @param schema - Zod 验证 Schema
 * @param data - 待验证的数据
 * @returns 验证通过的数据
 */
export function validateRequest<T>(schema: ZodSchema<T>, data: unknown): T {
  return Validator.validate(schema, data);
}
