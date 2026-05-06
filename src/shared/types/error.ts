/**
 * 错误类型定义
 *
 * 定义业务错误相关的类型，用于统一的错误处理
 */

/**
 * 业务错误选项
 * 用于创建业务错误实例时传递的参数
 */
export interface BusinessErrorOptions {
  /** 错误状态码 */
  code: number;
  /** 错误消息 */
  message: string;
  /** 错误详情，可包含额外的错误信息 */
  details?: any;
}

/**
 * 错误详情
 * 用于存储结构化的错误详细信息，如表单验证错误
 */
export interface ErrorDetails {
  [key: string]: string | string[];
}
