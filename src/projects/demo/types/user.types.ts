/**
 * Demo 项目用户类型定义
 *
 * 定义用户相关的验证 schema 和 TypeScript 类型
 * 使用 Zod 进行运行时验证
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { z } from 'zod';

/** 用户创建验证 schema */
export const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email format'),
  age: z.number().int().min(1).max(150).optional(),
});

/** 用户更新验证 schema */
export const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email('Invalid email format').optional(),
  age: z.number().int().min(1).max(150).optional(),
});

/** 用户查询验证 schema */
export const getUserQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  name: z.string().optional(),
  email: z.string().optional(),
});

/** 用户创建输入类型 */
export type CreateUserInput = z.infer<typeof createUserSchema>;

/** 用户更新输入类型 */
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

/** 用户查询参数类型 */
export type GetUserQuery = z.infer<typeof getUserQuerySchema>;

/** 用户响应类型 */
export interface UserResponse {
  /** 用户 ID */
  id: string;
  /** 用户名称 */
  name: string;
  /** 用户邮箱 */
  email: string;
  /** 用户年龄 */
  age?: number;
  /** 创建时间戳 */
  createdAt: number;
  /** 更新时间戳 */
  updatedAt: number;
}
