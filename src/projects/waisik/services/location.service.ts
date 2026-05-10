/**
 * 地理位置查询服务
 *
 * 基于 MongoDB 2dsphere 索引提供地理位置查询功能
 */

import { Connection } from 'mongoose';
import { getShopModel } from '../models/Shop';
import type { IShop } from '../types/shop.types';

/**
 * 地理位置服务类
 */
export class LocationService {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 查找附近的店铺
   * @param lat - 纬度
   * @param lng - 经度
   * @param radius - 搜索半径（米），默认 5000
   * @param limit - 返回数量限制，默认 20
   * @param categoryId - 分类 ID（可选）
   */
  async findNearbyShops(
    lat: number,
    lng: number,
    radius: number = 5000,
    limit: number = 20,
    categoryId?: string
  ): Promise<IShop[]> {
    const ShopModel = getShopModel(this.connection);

    const filter: any = {
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          $maxDistance: radius,
        },
      },
      status: 'active',
    };

    if (categoryId) {
      filter.category = categoryId;
    }

    const shops = await ShopModel.find(filter)
      .limit(limit)
      .populate('category', 'name icon')
      .lean();

    return shops as any[];
  }

  /**
   * 计算两点之间的距离（米）
   * 使用 Haversine 公式
   * @param lat1 - 点1纬度
   * @param lng1 - 点1经度
   * @param lat2 - 点2纬度
   * @param lng2 - 点2经度
   */
  calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371e3; // 地球半径（米）
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lng2 - lng1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * 查找指定范围内的店铺（使用 $geoWithin）
   * @param lat - 中心点纬度
   * @param lng - 中心点经度
   * @param radius - 搜索半径（米）
   */
  async findShopsWithinRadius(
    lat: number,
    lng: number,
    radius: number
  ): Promise<IShop[]> {
    const ShopModel = getShopModel(this.connection);

    const shops = await ShopModel.find({
      location: {
        $geoWithin: {
          $centerSphere: [[lng, lat], radius / 6371000], // 转换为弧度
        },
      },
      status: 'active',
    })
      .populate('category', 'name icon')
      .lean();

    return shops as any[];
  }
}
