/**
 * 举报数据模型
 *
 * 定义举报记录的 Mongoose Schema 和模型
 * 支持举报笔记、评论、用户，管理员审核处理
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';

/**
 * 举报对象类型枚举
 */
export type ReportTargetType = 'record' | 'comment' | 'user';

/**
 * 举报原因枚举
 */
export type ReportReason = 'spam' | 'inappropriate' | 'fake' | 'other';

/**
 * 举报状态枚举
 */
export type ReportStatus = 'pending' | 'processing' | 'resolved' | 'rejected';

/**
 * 举报文档接口
 */
export interface IReportDocument extends Document {
  reporter: Schema.Types.ObjectId; // 举报人用户 ID
  targetType: ReportTargetType; // 举报对象类型
  targetId: Schema.Types.ObjectId; // 被举报对象 ID
  reason: ReportReason; // 举报原因
  description: string; // 详细说明
  status: ReportStatus; // 处理状态
  handler?: Schema.Types.ObjectId; // 处理人管理员 ID
  handleResult?: string; // 处理结果说明
  createdAt: Date; // 创建时间
  updatedAt: Date; // 更新时间
}

/**
 * 举报模型接口
 */
export interface IReportModel extends Model<IReportDocument> {
  findByStatus(status: ReportStatus, limit?: number): Promise<IReportDocument[]>;
  findByReporter(userId: string, limit?: number): Promise<IReportDocument[]>;
  countByReporterToday(userId: string): Promise<number>;
  checkDuplicate(reporterId: string, targetType: ReportTargetType, targetId: string): Promise<boolean>;
}

/**
 * 举报 Schema
 */
const reportSchema = new Schema<IReportDocument>(
  {
    // 举报人用户 ID
    reporter: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    // 举报对象类型
    targetType: {
      type: String,
      enum: ['record', 'comment', 'user'],
      required: true,
    },

    // 被举报对象 ID
    targetId: {
      type: Schema.Types.ObjectId,
      required: true,
    },

    // 举报原因
    reason: {
      type: String,
      enum: ['spam', 'inappropriate', 'fake', 'other'],
      required: true,
    },

    // 详细说明
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    // 处理状态
    status: {
      type: String,
      enum: ['pending', 'processing', 'resolved', 'rejected'],
      default: 'pending',
      required: true,
    },

    // 处理人管理员 ID
    handler: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // 处理结果说明
    handleResult: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

// 状态 + 创建时间复合索引（查询待处理举报）
reportSchema.index({ status: 1, createdAt: -1 });

// 举报人 + 创建时间复合索引（查询用户的举报记录）
reportSchema.index({ reporter: 1, createdAt: -1 });

// 举报对象复合索引（查询某对象的举报记录）
reportSchema.index({ targetType: 1, targetId: 1 });

// 处理人 + 创建时间复合索引（查询管理员处理的举报）
reportSchema.index({ handler: 1, createdAt: -1 });

// ============ 静态方法 ============

/**
 * 按状态查询举报列表
 * @param status - 举报状态
 * @param limit - 返回数量限制
 */
reportSchema.statics.findByStatus = function (
  status: ReportStatus,
  limit: number = 20
) {
  return this.find({ status })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('reporter', 'nickname avatar')
    .populate('handler', 'nickname');
};

/**
 * 查询某用户的举报记录
 * @param userId - 用户 ID
 * @param limit - 返回数量限制
 */
reportSchema.statics.findByReporter = function (
  userId: string,
  limit: number = 20
) {
  return this.find({
    reporter: new Types.ObjectId(userId),
  } as any)
    .sort({ createdAt: -1 })
    .limit(limit);
};

/**
 * 统计用户今天的举报次数
 * @param userId - 用户 ID
 */
reportSchema.statics.countByReporterToday = function (userId: string): Promise<number> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return this.countDocuments({
    reporter: new Types.ObjectId(userId),
    createdAt: { $gte: today },
  } as any);
};

/**
 * 检查是否重复举报
 * @param reporterId - 举报人 ID
 * @param targetType - 举报对象类型
 * @param targetId - 被举报对象 ID
 */
reportSchema.statics.checkDuplicate = async function (
  reporterId: string,
  targetType: ReportTargetType,
  targetId: string
): Promise<boolean> {
  const count = await this.countDocuments({
    reporter: new Types.ObjectId(reporterId),
    targetType,
    targetId: new Types.ObjectId(targetId),
  } as any);
  return count > 0;
};

/**
 * 创建举报模型工厂函数
 * @param connection - 数据库连接
 * @returns Report 模型
 */
export function createReportModel(connection: Connection): IReportModel {
  return connection.model<IReportDocument, IReportModel>(
    'Report',
    reportSchema,
    'reports'
  );
}

/**
 * 获取举报模型
 * @param connection - 数据库连接
 * @returns Report 模型
 */
export function getReportModel(connection: Connection): IReportModel {
  if (connection.models.Report) {
    return connection.models.Report as IReportModel;
  }
  return createReportModel(connection);
}
