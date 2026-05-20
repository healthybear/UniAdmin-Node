/**
 * 评论控制器
 *
 * 处理评论相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { z } from 'zod';
import { CommentService } from '../services/comment.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';

/**
 * 创建评论 DTO Schema
 */
const CreateCommentSchema = z.object({
  recordId: z.string().min(1, '笔记 ID 不能为空'),
  content: z.string().min(1, '评论内容不能为空').max(500, '评论内容不能超过 500 字符'),
});

/**
 * 回复评论 DTO Schema
 */
const ReplyCommentSchema = z.object({
  recordId: z.string().min(1, '笔记 ID 不能为空'),
  parentCommentId: z.string().min(1, '父评论 ID 不能为空'),
  replyToUserId: z.string().min(1, '回复用户 ID 不能为空'),
  content: z.string().min(1, '评论内容不能为空').max(500, '评论内容不能超过 500 字符'),
});

/**
 * 查询评论列表 Query Schema
 */
const GetCommentsQuerySchema = z.object({
  recordId: z.string().min(1, '笔记 ID 不能为空'),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 查询回复列表 Query Schema
 */
const GetRepliesQuerySchema = z.object({
  commentId: z.string().min(1, '评论 ID 不能为空'),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 评论控制器类
 */
export class CommentController {
  private commentService: CommentService;

  constructor(connection: Connection) {
    this.commentService = new CommentService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/comments:
   *   post:
   *     summary: 发表评论
   *     description: 对探店笔记发表一级评论（需要登录）
   *     tags:
   *       - Waisik - 评论
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - recordId
   *               - content
   *             properties:
   *               recordId:
   *                 type: string
   *                 description: 笔记 ID
   *               content:
   *                 type: string
   *                 description: 评论内容（1-500 字符）
   *     responses:
   *       200:
   *         description: 评论成功
   *       400:
   *         description: 参数错误
   *       401:
   *         description: 未登录
   *       404:
   *         description: 笔记不存在
   */
  createComment = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const dto = Validator.validate(CreateCommentSchema, req.body);

    const comment = await this.commentService.createComment(
      userId,
      dto.recordId,
      dto.content
    );

    return successResponse(res, comment, '评论成功');
  };

  /**
   * @swagger
   * /v1/waisik/comments/reply:
   *   post:
   *     summary: 回复评论
   *     description: 回复一级评论（二级评论）（需要登录）
   *     tags:
   *       - Waisik - 评论
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - recordId
   *               - parentCommentId
   *               - replyToUserId
   *               - content
   *             properties:
   *               recordId:
   *                 type: string
   *                 description: 笔记 ID
   *               parentCommentId:
   *                 type: string
   *                 description: 父评论 ID
   *               replyToUserId:
   *                 type: string
   *                 description: 回复的用户 ID
   *               content:
   *                 type: string
   *                 description: 评论内容（1-500 字符）
   *     responses:
   *       200:
   *         description: 回复成功
   *       400:
   *         description: 参数错误
   *       401:
   *         description: 未登录
   *       404:
   *         description: 笔记或评论不存在
   */
  replyComment = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const dto = Validator.validate(ReplyCommentSchema, req.body);

    const comment = await this.commentService.replyComment(
      userId,
      dto.recordId,
      dto.parentCommentId,
      dto.replyToUserId,
      dto.content
    );

    return successResponse(res, comment, '回复成功');
  };

  /**
   * @swagger
   * /v1/waisik/comments:
   *   get:
   *     summary: 查询笔记评论列表
   *     description: 查询某笔记的一级评论列表
   *     tags:
   *       - Waisik - 评论
   *     parameters:
   *       - in: query
   *         name: recordId
   *         required: true
   *         schema:
   *           type: string
   *         description: 笔记 ID
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   *       400:
   *         description: 参数错误
   */
  getRecordComments = async (req: Request, res: Response) => {
    const query = Validator.validate(GetCommentsQuerySchema, req.query);

    const result = await this.commentService.getRecordComments(
      query.recordId,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/comments/replies:
   *   get:
   *     summary: 查询评论回复列表
   *     description: 查询某评论的二级回复列表
   *     tags:
   *       - Waisik - 评论
   *     parameters:
   *       - in: query
   *         name: commentId
   *         required: true
   *         schema:
   *           type: string
   *         description: 评论 ID
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   *       400:
   *         description: 参数错误
   */
  getCommentReplies = async (req: Request, res: Response) => {
    const query = Validator.validate(GetRepliesQuerySchema, req.query);

    const result = await this.commentService.getCommentReplies(
      query.commentId,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/comments/{id}:
   *   delete:
   *     summary: 删除评论
   *     description: 删除自己的评论（需要登录）
   *     tags:
   *       - Waisik - 评论
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 评论 ID
   *     responses:
   *       200:
   *         description: 删除成功
   *       401:
   *         description: 未登录
   *       403:
   *         description: 无权删除
   *       404:
   *         description: 评论不存在
   */
  deleteComment = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const commentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    await this.commentService.deleteComment(userId, commentId);

    return successResponse(res, null, '删除成功');
  };

  /**
   * @swagger
   * /v1/waisik/comments/{id}/like:
   *   post:
   *     summary: 点赞评论
   *     description: 对评论点赞（需要登录）
   *     tags:
   *       - Waisik - 评论
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 评论 ID
   *     responses:
   *       200:
   *         description: 点赞成功
   *       400:
   *         description: 已点赞
   *       401:
   *         description: 未登录
   *       404:
   *         description: 评论不存在
   */
  likeComment = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const commentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    await this.commentService.likeComment(userId, commentId);

    return successResponse(res, null, '点赞成功');
  };

  /**
   * @swagger
   * /v1/waisik/comments/{id}/unlike:
   *   post:
   *     summary: 取消点赞评论
   *     description: 取消对评论的点赞（需要登录）
   *     tags:
   *       - Waisik - 评论
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 评论 ID
   *     responses:
   *       200:
   *         description: 取消点赞成功
   *       400:
   *         description: 尚未点赞
   *       401:
   *         description: 未登录
   *       404:
   *         description: 评论不存在
   */
  unlikeComment = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const commentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    await this.commentService.unlikeComment(userId, commentId);

    return successResponse(res, null, '取消点赞成功');
  };
}
