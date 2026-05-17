/**
 * Waisik 项目路由入口
 *
 * 注册所有 Waisik 项目的子路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { logger } from '../../../shared/utils/logger';
import { createShopRoutes } from './shop.routes';
import { createExploreRecordRoutes } from './explore-record.routes';
import { createCategoryRoutes } from './category.routes';
import { createFavoriteRoutes } from './favorite.routes';
import { createLikeRoutes } from './like.routes';
import { createUserRoutes } from './user.routes';
import { createUploadRoutes } from './upload.routes';

/**
 * 创建 Waisik 项目路由
 * @param connection - 数据库连接
 */
export function createWaisikRoutes(connection: Connection): Router {
  const router = Router();

  // 添加测试路由
  router.get('/test', asyncHandler((_req, res) => {
    res.json({ message: 'Waisik routes working!' });
  }));

  // 注册子路由
  const shopRoutes = createShopRoutes(connection);
  const exploreRecordRoutes = createExploreRecordRoutes(connection);
  const categoryRoutes = createCategoryRoutes(connection);
  const favoriteRoutes = createFavoriteRoutes(connection);
  const likeRoutes = createLikeRoutes(connection);
  const userRoutes = createUserRoutes(connection);
  const uploadRoutes = createUploadRoutes(connection);

  router.use('/shops', shopRoutes);
  router.use('/explore-records', exploreRecordRoutes);
  router.use('/categories', categoryRoutes);
  router.use('/favorites', favoriteRoutes);
  router.use('/likes', likeRoutes);
  router.use('/users', userRoutes);
  router.use('/upload', uploadRoutes);

  logger.info('Waisik sub-routes registered', {
    shops: !!shopRoutes,
    exploreRecords: !!exploreRecordRoutes,
    categories: !!categoryRoutes,
    favorites: !!favoriteRoutes,
    likes: !!likeRoutes,
    users: !!userRoutes,
    upload: !!uploadRoutes,
  });

  return router;
}
