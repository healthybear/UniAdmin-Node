/**
 * 分类数据模型
 *
 * 定义店铺分类的 Mongoose Schema 和模型
 * 用于店铺分类管理和筛选
 */

import { Schema, Document, Model, Connection } from 'mongoose';

/**
 * 分类文档接口
 */
export interface ICategoryDocument extends Document {
  name: string;
  icon?: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 分类模型接口
 */
export interface ICategoryModel extends Model<ICategoryDocument> {
  findActive(): Promise<ICategoryDocument[]>;
}

/**
 * 分类 Schema
 */
const categorySchema = new Schema<ICategoryDocument>(
  {
    // 分类名称
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 50,
    },

    // 图标
    icon: {
      type: String,
      trim: true,
    },

    // 描述
    description: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    // 排序顺序（数字越小越靠前）
    sortOrder: {
      type: Number,
      default: 0,
    },

    // 是否启用
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

// 名称唯一索引
categorySchema.index({ name: 1 }, { unique: true });

// 排序索引
categorySchema.index({ sortOrder: 1, isActive: 1 });

// ============ 静态方法 ============

/**
 * 查找所有启用的分类（按排序顺序）
 */
categorySchema.statics.findActive = function () {
  return this.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
};

/**
 * 创建分类模型工厂函数
 * @param connection - 数据库连接
 * @returns Category 模型
 */
export function createCategoryModel(connection: Connection): ICategoryModel {
  return connection.model<ICategoryDocument, ICategoryModel>('Category', categorySchema);
}

/**
 * 获取分类模型
 * @param connection - 数据库连接
 * @returns Category 模型
 */
export function getCategoryModel(connection: Connection): ICategoryModel {
  if (connection.models.Category) {
    return connection.models.Category as ICategoryModel;
  }
  return createCategoryModel(connection);
}
