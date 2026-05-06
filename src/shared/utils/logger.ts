/**
 * 日志工具
 *
 * 基于 winston 实现的日志系统，支持控制台输出和文件记录
 * 自动脱敏敏感字段，支持日志轮转和分级记录
 */

import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';
import config from '../../config';

// 敏感字段列表
const SENSITIVE_FIELDS = ['password', 'token', 'accessToken', 'refreshToken', 'secret', 'apiKey'];

/**
 * 脱敏函数
 * 递归遍历对象，将敏感字段的值替换为 '***'
 *
 * @param obj - 需要脱敏的对象
 * @returns 脱敏后的对象
 */
function sanitize(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitize);
  }

  const sanitized: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_FIELDS.includes(key.toLowerCase())) {
      sanitized[key] = '***';
    } else if (typeof value === 'object') {
      sanitized[key] = sanitize(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

// 自定义格式化
const customFormat = winston.format.printf(({ level, message, timestamp, ...meta }) => {
  const sanitizedMeta = Object.keys(meta).length > 0 ? JSON.stringify(sanitize(meta)) : '';
  return `${timestamp} [${level.toUpperCase()}]: ${message} ${sanitizedMeta}`;
});

// 日志传输配置
const transports: winston.transport[] = [
  // 控制台输出
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      customFormat
    ),
  }),
];

// 生产环境添加文件日志
if (config.env === 'production' || config.env === 'development') {
  const logDir = path.join(process.cwd(), 'logs');

  // 所有日志
  transports.push(
    new DailyRotateFile({
      dirname: logDir,
      filename: 'app-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        customFormat
      ),
    })
  );

  // 错误日志单独记录
  transports.push(
    new DailyRotateFile({
      level: 'error',
      dirname: logDir,
      filename: 'error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        customFormat
      ),
    })
  );
}

// 创建 logger 实例
export const logger = winston.createLogger({
  level: config.logging.level,
  transports,
});

// 导出便捷方法
export default logger;
