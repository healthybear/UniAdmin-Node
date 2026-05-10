/**
 * 收藏数据模型
 *
 * 定义用户收藏店铺的 Mongoose Schema 和模型
 * 使用唯一索引防止重复收藏
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';

/**
 * 收藏文档接口
 */
export interface IFavoriteDocument extends Document {
  user: Schema.Types.ObjectId;
  shop: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 收藏模型接口
 */
export interface IFavoriteModel extends Model<IFavoriteDocument> {
  findByUser(userId: string, limit?: number): Promise<IFavoriteDocument[]>;
  checkFavorite(userId: string, shopId: string): Promise<boolean>;
}

/**
 * 收藏 Schema
 */
const favoriteSchema = new Schema<IFavoriteDocument>(
  {
    // 用户 ID
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // 店铺 ID
    shop: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

// 用户 + 店铺唯一索引（防止重复收藏）
favoriteSchema.index({ user: 1, shop: 1 }, { unique: true });

// 用户 + 创建时间索引（查询用户的收藏列表）
favoriteSchema.index({ user: 1, createdAt: -1 });

// 店铺索引（统计店铺被收藏次数）
favoriteSchema.index({ shop: 1 });

// ============ 静态方法 ============

/**
 * 查找用户的收藏列表
 * @param userId - 用户 ID
 * @param limit - 返回数量限制
 */
favoriteSchema.statics.findByUser = function (
  userId: string,
  limit: number = 20
) {
  return this.find({ user: new Types.ObjectId(userId) } as any)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('shop');
};

/**
 * 检查用户是否收藏了某店铺
 * @param userId - 用户 ID
 * @param shopId - 店铺 ID
 */
favoriteSchema.statics.checkFavorite = async function (
  userId: string,
  shopId: string
): Promise<boolean> {
  const favorite = await this.findOne({
    user: new Types.ObjectId(userId),
    shop: new Types.ObjectId(shopId)
  } as any);
  return !!favorite;
};

/**
 * 创建收藏模型工厂函数
 * @param connection - 数据库连接
 * @returns Favorite 模型
 */
export function createFavoriteModel(connection: Connection): IFavoriteModel {
  return connection.model<IFavoriteDocument, IFavoriteModel>('Favorite', favoriteSchema);
}

/**
 * 获取收藏模型
 * @param connection - 数据库连接
 * @returns Favorite 模型
 */
export function getFavoriteModel(connection: Connection): IFavoriteModel {
  if (connection.models.Favorite) {
    return connection.models.Favorite as IFavoriteModel;
  }
  return createFavoriteModel(connection);
}
