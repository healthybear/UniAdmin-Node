import { z } from 'zod';

// 用户创建验证 schema
export const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email format'),
  age: z.number().int().min(1).max(150).optional(),
});

// 用户更新验证 schema
export const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email('Invalid email format').optional(),
  age: z.number().int().min(1).max(150).optional(),
});

// 用户查询验证 schema
export const getUserQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  name: z.string().optional(),
  email: z.string().optional(),
});

// TypeScript 类型推导
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type GetUserQuery = z.infer<typeof getUserQuerySchema>;

// 用户响应类型
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  age?: number;
  createdAt: number;
  updatedAt: number;
}
