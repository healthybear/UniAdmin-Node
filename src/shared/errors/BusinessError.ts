/**
 * 业务错误类
 *
 * 用于表示可预期的业务逻辑错误，与系统错误区分
 * 业务错误通常不需要告警，而是返回给客户端进行处理
 */

import { BusinessErrorOptions } from '../types/error';

/**
 * 业务错误类
 *
 * 继承自 Error，用于统一处理业务逻辑中的可预期错误
 */
export class BusinessError extends Error {
  /** 错误状态码 */
  public readonly code: number;
  /** 错误详情 */
  public readonly details?: any;
  /** 是否为可操作的错误（业务错误通常是可操作的） */
  public readonly isOperational: boolean;

  /**
   * 创建业务错误实例
   *
   * @param options - 错误选项
   */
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
