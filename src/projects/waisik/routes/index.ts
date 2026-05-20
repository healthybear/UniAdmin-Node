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
import { createCommentRoutes } from './comment.routes';
import { createFollowRoutes } from './follow.routes';
import { createExploreRoutes } from './explore.routes';
import { createSearchRoutes } from './search.routes';
import { createNotificationRoutes } from './notification.routes';
import { createReportRoutes } from './report.routes';
import { createStatsRoutes } from './stats.routes';
import { createAdminRoutes } from './admin.routes';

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
  const commentRoutes = createCommentRoutes(connection);
  const followRoutes = createFollowRoutes(connection);
  const exploreRoutes = createExploreRoutes(connection);
  const searchRoutes = createSearchRoutes(connection);
  const notificationRoutes = createNotificationRoutes(connection);
  const reportRoutes = createReportRoutes(connection);
  const statsRoutes = createStatsRoutes(connection);
  const adminRoutes = createAdminRoutes(connection);

  router.use('/shops', shopRoutes);
  router.use('/explore-records', exploreRecordRoutes);
  router.use('/categories', categoryRoutes);
  router.use('/favorites', favoriteRoutes);
  router.use('/likes', likeRoutes);
  router.use('/users', userRoutes);
  router.use('/upload', uploadRoutes);
  router.use('/comments', commentRoutes);
  router.use('/follows', followRoutes);
  router.use('/explore', exploreRoutes);
  router.use('/search', searchRoutes);
  router.use('/notifications', notificationRoutes);
  router.use('/reports', reportRoutes);
  router.use('/stats', statsRoutes);
  router.use('/admin', adminRoutes);

  logger.info('Waisik sub-routes registered', {
    shops: !!shopRoutes,
    exploreRecords: !!exploreRecordRoutes,
    categories: !!categoryRoutes,
    favorites: !!favoriteRoutes,
    likes: !!likeRoutes,
    users: !!userRoutes,
    upload: !!uploadRoutes,
    comments: !!commentRoutes,
    follows: !!followRoutes,
    explore: !!exploreRoutes,
    search: !!searchRoutes,
    notifications: !!notificationRoutes,
    reports: !!reportRoutes,
    stats: !!statsRoutes,
    admin: !!adminRoutes,
  });

  return router;
}
