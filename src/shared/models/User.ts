/**
 * 用户数据模型
 *
 * 定义用户的 Mongoose Schema 和模型
 * 支持手机号登录、微信登录、多设备管理和项目级角色
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Schema, Document, Model, Connection } from 'mongoose';
import bcrypt from 'bcryptjs';
import {
  GlobalRole,
  AccountStatus,
  IDevice,
  IWechatInfo,
} from '../types/auth.types';

/**
 * 用户文档接口
 */
export interface IUser extends Document {
  phone?: string;
  password?: string;
  nickname?: string;
  avatarUrl?: string;
  globalRole: GlobalRole;
  projectRoles: Map<string, string>;
  status: AccountStatus;
  wechat?: IWechatInfo;
  devices: IDevice[];
  followerCount: number;
  followingCount: number;
  recordCount: number;
  lastLoginAt?: Date;
  lastLoginIp?: string;
  createdAt: Date;
  updatedAt: Date;

  // 实例方法
  comparePassword(candidatePassword: string): Promise<boolean>;
  addDevice(device: IDevice): Promise<void>;
  removeDevice(deviceId: string): Promise<void>;
  updateLastLogin(ip?: string): Promise<void>;
}

/**
 * 用户模型接口（包含静态方法）
 */
export interface IUserModel extends Model<IUser> {
  findByPhone(phone: string): Promise<IUser | null>;
  findByWechatOpenid(openid: string): Promise<IUser | null>;
  findByWechatUnionid(unionid: string): Promise<IUser | null>;
}

/**
 * 用户 Schema
 */
const userSchema = new Schema<IUser>(
  {
    // 手机号（唯一，可选）
    phone: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
      match: /^1[3-9]\d{9}$/,
    },

    // 密码（可选，bcrypt 加密）
    password: {
      type: String,
      select: false, // 默认查询不返回密码
    },

    // 昵称
    nickname: {
      type: String,
      trim: true,
      maxlength: 50,
    },

    // 头像
    avatarUrl: {
      type: String,
      trim: true,
    },

    // 全局角色
    globalRole: {
      type: String,
      enum: Object.values(GlobalRole),
      default: GlobalRole.USER,
      required: true,
    },

    // 项目角色（对象形式：{ projectName: role }）
    projectRoles: {
      type: Map,
      of: String,
      default: {},
    },

    // 账号状态
    status: {
      type: String,
      enum: Object.values(AccountStatus),
      default: AccountStatus.ACTIVE,
      required: true,
    },

    // 微信信息
    wechat: {
      openid: {
        type: String,
        sparse: true,
        unique: true,
      },
      unionid: {
        type: String,
        sparse: true,
      },
      nickname: String,
      avatarUrl: String,
    },

    // 设备列表
    devices: [
      {
        deviceId: {
          type: String,
          required: true,
        },
        deviceType: {
          type: String,
          enum: ['ios', 'android', 'web', 'miniprogram'],
          required: true,
        },
        deviceName: String,
        lastLoginAt: {
          type: Date,
          default: Date.now,
        },
        lastLoginIp: String,
      },
    ],

    // 粉丝数量
    followerCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 关注数量
    followingCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 笔记数量
    recordCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 最后登录时间
    lastLoginAt: Date,

    // 最后登录 IP
    lastLoginIp: String,
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

userSchema.index({ phone: 1 });
userSchema.index({ 'wechat.openid': 1 });
userSchema.index({ 'wechat.unionid': 1 });
userSchema.index({ globalRole: 1 });
userSchema.index({ status: 1 });
userSchema.index({ 'devices.deviceId': 1 });
userSchema.index({ createdAt: -1 });

// 文本搜索索引（昵称、手机号）
userSchema.index({ nickname: 'text', phone: 'text' });

// ============ 中间件 ============

/**
 * 保存前中间件：密码加密
 */
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  if (this.password) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
});

// ============ 实例方法 ============

/**
 * 比较密码
 */
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  if (!this.password) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * 添加设备
 */
userSchema.methods.addDevice = async function (device: IDevice): Promise<void> {
  // 检查设备是否已存在
  const existingDeviceIndex = this.devices.findIndex(
    (d: IDevice) => d.deviceId === device.deviceId
  );

  if (existingDeviceIndex !== -1) {
    // 更新现有设备信息
    this.devices[existingDeviceIndex] = device;
  } else {
    // 添加新设备
    this.devices.push(device);
  }

  await this.save();
};

/**
 * 移除设备
 */
userSchema.methods.removeDevice = async function (deviceId: string): Promise<void> {
  this.devices = this.devices.filter((d: IDevice) => d.deviceId !== deviceId);
  await this.save();
};

/**
 * 更新最后登录信息
 */
userSchema.methods.updateLastLogin = async function (ip?: string): Promise<void> {
  this.lastLoginAt = new Date();
  if (ip) {
    this.lastLoginIp = ip;
  }
  await this.save();
};

// ============ 静态方法 ============

/**
 * 根据手机号查找用户
 */
userSchema.statics.findByPhone = function (phone: string) {
  return this.findOne({ phone });
};

/**
 * 根据微信 openid 查找用户
 */
userSchema.statics.findByWechatOpenid = function (openid: string) {
  return this.findOne({ 'wechat.openid': openid });
};

/**
 * 根据微信 unionid 查找用户
 */
userSchema.statics.findByWechatUnionid = function (unionid: string) {
  return this.findOne({ 'wechat.unionid': unionid });
};

/**
 * 创建用户模型工厂函数
 * @param connection - 数据库连接
 * @returns User 模型
 */
export function createUserModel(connection: Connection): IUserModel {
  return connection.model<IUser, IUserModel>('User', userSchema);
}

/**
 * 获取用户模型（用于特定项目）
 * @param connection - 数据库连接
 * @returns User 模型
 */
export function getUserModel(connection: Connection): IUserModel {
  // 如果模型已存在，直接返回
  if (connection.models.User) {
    return connection.models.User as IUserModel;
  }
  // 否则创建新模型
  return createUserModel(connection);
}
