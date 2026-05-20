/**
 * 举报业务逻辑服务
 *
 * 提供举报的提交、查询、处理等功能
 */

import { Connection, Types } from 'mongoose';
import { getReportModel, ReportTargetType, ReportReason, ReportStatus } from '../models/Report';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { getCommentModel } from '../models/Comment';
import { getUserModel } from '../../../shared/models/User';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';

/**
 * 举报服务类
 */
export class ReportService {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 提交举报
   * @param reporterId - 举报人用户 ID
   * @param targetType - 举报对象类型
   * @param targetId - 被举报对象 ID
   * @param reason - 举报原因
   * @param description - 详细说明
   */
  async submitReport(
    reporterId: string,
    targetType: ReportTargetType,
    targetId: string,
    reason: ReportReason,
    description: string
  ): Promise<any> {
    const ReportModel = getReportModel(this.connection);

    // 验证被举报对象是否存在
    await this.validateTarget(targetType, targetId);

    // 检查今日举报次数（最多 10 次）
    const todayCount = await ReportModel.countByReporterToday(reporterId);
    if (todayCount >= 10) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '今日举报次数已达上限（10 次）' });
    }

    // 检查是否重复举报
    const isDuplicate = await ReportModel.checkDuplicate(reporterId, targetType, targetId);
    if (isDuplicate) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '您已举报过该内容' });
    }

    // 创建举报
    const report = await ReportModel.create({
      reporter: new Types.ObjectId(reporterId),
      targetType,
      targetId: new Types.ObjectId(targetId),
      reason,
      description,
    } as any);

    return report;
  }

  /**
   * 查询举报列表（管理员）
   * @param status - 举报状态（可选）
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getReports(
    status?: ReportStatus,
    page: number = 1,
    limit: number = 20
  ): Promise<{ reports: any[]; total: number; page: number; limit: number }> {
    const ReportModel = getReportModel(this.connection);

    const skip = (page - 1) * limit;

    const query: any = {};
    if (status) {
      query.status = status;
    }

    const [reports, total] = await Promise.all([
      ReportModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('reporter', 'nickname avatarUrl')
        .populate('handler', 'nickname'),
      ReportModel.countDocuments(query),
    ]);

    return {
      reports,
      total,
      page,
      limit,
    };
  }

  /**
   * 处理举报（管理员）
   * @param handlerId - 处理人管理员 ID
   * @param reportId - 举报 ID
   * @param status - 处理结果状态
   * @param handleResult - 处理结果说明
   */
  async handleReport(
    handlerId: string,
    reportId: string,
    status: 'resolved' | 'rejected',
    handleResult: string
  ): Promise<void> {
    const ReportModel = getReportModel(this.connection);

    const report = await ReportModel.findById(reportId);
    if (!report) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '举报不存在' });
    }

    if (report.status !== 'pending' && report.status !== 'processing') {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '该举报已处理' });
    }

    // 更新举报状态
    report.status = status;
    report.handler = new Types.ObjectId(handlerId) as any;
    report.handleResult = handleResult;
    await report.save();
  }

  /**
   * 查询我的举报记录
   * @param userId - 用户 ID
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getMyReports(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ reports: any[]; total: number; page: number; limit: number }> {
    const ReportModel = getReportModel(this.connection);

    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
      ReportModel.find({
        reporter: new Types.ObjectId(userId),
      } as any)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ReportModel.countDocuments({
        reporter: new Types.ObjectId(userId),
      } as any),
    ]);

    return {
      reports,
      total,
      page,
      limit,
    };
  }

  /**
   * 举报统计
   */
  async getReportStats(): Promise<{
    total: number;
    pending: number;
    processing: number;
    resolved: number;
    rejected: number;
  }> {
    const ReportModel = getReportModel(this.connection);

    const [total, pending, processing, resolved, rejected] = await Promise.all([
      ReportModel.countDocuments(),
      ReportModel.countDocuments({ status: 'pending' }),
      ReportModel.countDocuments({ status: 'processing' }),
      ReportModel.countDocuments({ status: 'resolved' }),
      ReportModel.countDocuments({ status: 'rejected' }),
    ]);

    return {
      total,
      pending,
      processing,
      resolved,
      rejected,
    };
  }

  /**
   * 验证被举报对象是否存在
   * @param targetType - 举报对象类型
   * @param targetId - 被举报对象 ID
   */
  private async validateTarget(targetType: ReportTargetType, targetId: string): Promise<void> {
    switch (targetType) {
      case 'record': {
        const ExploreRecordModel = getExploreRecordModel(this.connection);
        const record = await ExploreRecordModel.findById(targetId);
        if (!record) {
          throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '笔记不存在' });
        }
        break;
      }
      case 'comment': {
        const CommentModel = getCommentModel(this.connection);
        const comment = await CommentModel.findById(targetId);
        if (!comment) {
          throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '评论不存在' });
        }
        break;
      }
      case 'user': {
        const UserModel = getUserModel(this.connection);
        const user = await UserModel.findById(targetId);
        if (!user) {
          throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '用户不存在' });
        }
        break;
      }
    }
  }
}
