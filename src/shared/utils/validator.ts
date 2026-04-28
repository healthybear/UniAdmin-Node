import { z, ZodSchema, ZodError } from 'zod';
import { BusinessError } from '../errors/BusinessError';
import { ERROR_CODES } from '../constants/errorCodes';

export class Validator {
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

  static validateAsync<T>(schema: ZodSchema<T>, data: unknown): Promise<T> {
    return Promise.resolve(this.validate(schema, data));
  }
}

/**
 * 验证请求数据的便捷函数
 */
export function validateRequest<T>(schema: ZodSchema<T>, data: unknown): T {
  return Validator.validate(schema, data);
}
