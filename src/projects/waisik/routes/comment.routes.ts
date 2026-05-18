/**
 * 评论路由
 *
 * 定义评论相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { CommentController } from '../controllers/comment.controller';

/**
 * 创建评论路由
 * @param connection - 数据库连接
 */
export function createCommentRoutes(connection: Connection): Router {
  const router = Router();
  const commentController = new CommentController(connection);

  /**
   * @route   POST /api/v1/waisik/comments
   * @desc    发表评论
   * @access  Private
   */
  router.post('/', authenticate, asyncHandler(commentController.createComment));

  /**
   * @route   POST /api/v1/waisik/comments/reply
   * @desc    回复评论
   * @access  Private
   */
  router.post('/reply', authenticate, asyncHandler(commentController.replyComment));

  /**
   * @route   GET /api/v1/waisik/comments
   * @desc    查询笔记评论列表
   * @access  Public
   */
  router.get('/', asyncHandler(commentController.getRecordComments));

  /**
   * @route   GET /api/v1/waisik/comments/replies
   * @desc    查询评论回复列表
   * @access  Public
   */
  router.get('/replies', asyncHandler(commentController.getCommentReplies));

  /**
   * @route   DELETE /api/v1/waisik/comments/:id
   * @desc    删除评论
   * @access  Private
   */
  router.delete('/:id', authenticate, asyncHandler(commentController.deleteComment));

  /**
   * @route   POST /api/v1/waisik/comments/:id/like
   * @desc    点赞评论
   * @access  Private
   */
  router.post('/:id/like', authenticate, asyncHandler(commentController.likeComment));

  /**
   * @route   POST /api/v1/waisik/comments/:id/unlike
   * @desc    取消点赞评论
   * @access  Private
   */
  router.post('/:id/unlike', authenticate, asyncHandler(commentController.unlikeComment));

  return router;
}
