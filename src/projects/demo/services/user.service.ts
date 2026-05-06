/**
 * Demo 项目用户服务
 *
 * 处理用户相关的业务逻辑
 * 包括用户的增删改查操作
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { User, IUser } from '../models/User';
import { CreateUserInput, UpdateUserInput, GetUserQuery, UserResponse } from '../types/user.types';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';

export class UserService {
  /**
   * 创建用户
   */
  async createUser(data: CreateUserInput): Promise<UserResponse> {
    // 检查邮箱是否已存在
    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      throw new BusinessError({
        code: ERROR_CODES.USER_ALREADY_EXISTS,
        message: 'Email already exists',
      });
    }

    const user = await User.create(data);
    return this.toUserResponse(user);
  }

  /**
   * 获取用户列表（分页）
   */
  async getUsers(query: GetUserQuery) {
    const { page, limit, name, email } = query;

    // 构建查询条件
    const filter: any = {};
    if (name) {
      filter.name = { $regex: name, $options: 'i' };
    }
    if (email) {
      filter.email = { $regex: email, $options: 'i' };
    }

    // 计算分页
    const skip = (page - 1) * limit;

    // 并行查询数据和总数
    const [users, total] = await Promise.all([
      User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(filter),
    ]);

    return {
      data: users.map((user) => this.toUserResponse(user)),
      pagination: {
        page,
        pageSize: limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 根据 ID 获取用户
   */
  async getUserById(id: string): Promise<UserResponse> {
    const user = await User.findById(id);
    if (!user) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: 'User not found',
      });
    }
    return this.toUserResponse(user);
  }

  /**
   * 更新用户
   */
  async updateUser(id: string, data: UpdateUserInput): Promise<UserResponse> {
    // 如果更新邮箱，检查是否已存在
    if (data.email) {
      const existingUser = await User.findOne({ email: data.email, _id: { $ne: id } });
      if (existingUser) {
        throw new BusinessError({
          code: ERROR_CODES.USER_ALREADY_EXISTS,
          message: 'Email already exists',
        });
      }
    }

    const user = await User.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!user) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: 'User not found',
      });
    }

    return this.toUserResponse(user);
  }

  /**
   * 删除用户
   */
  async deleteUser(id: string): Promise<void> {
    const user = await User.findByIdAndDelete(id);
    if (!user) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: 'User not found',
      });
    }
  }

  /**
   * 转换为响应格式
   */
  private toUserResponse(user: IUser): UserResponse {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      age: user.age,
      createdAt: user.createdAt.getTime(),
      updatedAt: user.updatedAt.getTime(),
    };
  }
}

export const userService = new UserService();
