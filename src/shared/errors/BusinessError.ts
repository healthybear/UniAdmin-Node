import { BusinessErrorOptions } from '../types/error';

export class BusinessError extends Error {
  public readonly code: number;
  public readonly details?: any;
  public readonly isOperational: boolean;

  constructor(options: BusinessErrorOptions) {
    super(options.message);
    this.code = options.code;
    this.details = options.details;
    this.isOperational = true;
    this.name = 'BusinessError';

    // 保持正确的堆栈跟踪
    Error.captureStackTrace(this, this.constructor);
  }
}
