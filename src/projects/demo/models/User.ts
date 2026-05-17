/**
 * Demo 项目用户模型
 *
 * 定义 Demo 项目的用户数据模型
 * 使用 Proxy 模式动态获取数据库连接
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Schema, Document, Model } from 'mongoose';
import { databaseManager } from '../../../shared/database';
import demoConfig from '../project.config';

export interface IUser extends Document {
  name: string;
  email: string;
  age?: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    age: {
      type: Number,
      min: 1,
      max: 150,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// 索引
userSchema.index({ email: 1 });
userSchema.index({ name: 1 });

// 获取 demo 项目的数据库连接
function getUserModel(): Model<IUser> {
  const connection = databaseManager.getConnection(demoConfig.projectName);
  if (!connection) {
    throw new Error(`Database connection for project "${demoConfig.projectName}" not found`);
  }
  return connection.model<IUser>('User', userSchema);
}

// 导出模型获取函数
export const User = new Proxy({} as Model<IUser>, {
  get(_target, prop) {
    const model = getUserModel();
    const value = (model as any)[prop];
    return typeof value === 'function' ? value.bind(model) : value;
  },
});
