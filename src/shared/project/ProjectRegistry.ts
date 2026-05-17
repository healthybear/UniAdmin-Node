/**
 * 项目注册表
 *
 * 管理所有项目的注册、发现和加载顺序
 * 支持依赖解析、优先级排序和循环依赖检测
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { ProjectConfig, ProjectRuntimeInfo, ProjectLoadStatus } from './types';
import { logger } from '../utils/logger';

/**
 * 项目注册表类
 */
export class ProjectRegistry {
  /** 项目配置映射 */
  private projects: Map<string, ProjectConfig> = new Map();

  /** 项目运行时信息映射 */
  private runtimeInfo: Map<string, ProjectRuntimeInfo> = new Map();

  /** 项目加载顺序（已解析依赖） */
  private loadOrder: string[] = [];

  /**
   * 注册项目
   *
   * @param config - 项目配置
   */
  register(config: ProjectConfig): void {
    // 验证配置
    this.validateConfig(config);

    if (this.projects.has(config.projectName)) {
      logger.warn(`Project ${config.projectName} already registered, overwriting`);
    }

    this.projects.set(config.projectName, config);

    // 初始化运行时信息
    this.runtimeInfo.set(config.projectName, {
      config,
      status: config.enabled ? ProjectLoadStatus.UNLOADED : ProjectLoadStatus.DISABLED
    });

    logger.info(`Project registered: ${config.projectName}`, {
      displayName: config.displayName,
      version: config.version,
      enabled: config.enabled
    });
  }

  /**
   * 自动发现项目
   *
   * 扫描 projects 目录，查找并注册所有项目
   */
  async discoverProjects(): Promise<void> {
    const projectsDir = path.join(__dirname, '../../projects');

    try {
      const dirs = await fs.readdir(projectsDir, { withFileTypes: true });

      let discoveredCount = 0;

      for (const dir of dirs) {
        if (!dir.isDirectory()) continue;

        const projectName = dir.name;
        const configPath = path.join(projectsDir, projectName, 'project.config');

        try {
          // 在 Windows 上需要转换为 file:// URL
          const configUrl = new URL(`file:///${configPath.replace(/\\/g, '/')}`);

          logger.debug(`Attempting to load project config: ${configUrl.href}`);
          const configModule = await import(configUrl.href);
          const config = configModule.default || configModule;

          this.register(config);
          discoveredCount++;
        } catch (error) {
          logger.warn(`Failed to load project config for ${projectName}`, {
            configPath,
            error: error instanceof Error ? error.message : String(error)
          });
        }
      }

      // 解析依赖并排序
      this.resolveDependencies();

      logger.info(`Project discovery completed`, {
        total: this.projects.size,
        discovered: discoveredCount,
        enabled: this.getEnabledProjects().length
      });
    } catch (error) {
      logger.error('Failed to discover projects', { error });
      throw error;
    }
  }

  /**
   * 获取所有启用的项目（按加载顺序）
   *
   * @returns 启用的项目配置数组
   */
  getEnabledProjects(): ProjectConfig[] {
    return this.loadOrder
      .map(name => this.projects.get(name)!)
      .filter(p => p.enabled);
  }

  /**
   * 获取所有项目（包括禁用的）
   *
   * @returns 所有项目配置数组
   */
  getAllProjects(): ProjectConfig[] {
    return Array.from(this.projects.values());
  }

  /**
   * 获取单个项目配置
   *
   * @param name - 项目名称
   * @returns 项目配置，如果不存在则返回 undefined
   */
  getProject(name: string): ProjectConfig | undefined {
    return this.projects.get(name);
  }

  /**
   * 获取项目运行时信息
   *
   * @param name - 项目名称
   * @returns 项目运行时信息
   */
  getRuntimeInfo(name: string): ProjectRuntimeInfo | undefined {
    return this.runtimeInfo.get(name);
  }

  /**
   * 更新项目运行时信息
   *
   * @param name - 项目名称
   * @param updates - 要更新的字段
   */
  updateRuntimeInfo(name: string, updates: Partial<ProjectRuntimeInfo>): void {
    const info = this.runtimeInfo.get(name);
    if (info) {
      Object.assign(info, updates);
    }
  }

  /**
   * 获取项目加载顺序
   *
   * @returns 项目名称数组（按加载顺序）
   */
  getLoadOrder(): string[] {
    return [...this.loadOrder];
  }

  /**
   * 检查项目是否存在
   *
   * @param name - 项目名称
   * @returns 是否存在
   */
  hasProject(name: string): boolean {
    return this.projects.has(name);
  }

  /**
   * 解析依赖关系并确定加载顺序
   *
   * 使用拓扑排序算法，确保依赖项先于依赖者加载
   * 同时检测循环依赖
   */
  private resolveDependencies(): void {
    const visited = new Set<string>();
    const visiting = new Set<string>();
    const order: string[] = [];

    /**
     * 深度优先遍历
     */
    const visit = (name: string, path: string[] = []) => {
      if (visited.has(name)) return;

      if (visiting.has(name)) {
        const cycle = [...path, name].join(' -> ');
        throw new Error(`Circular dependency detected: ${cycle}`);
      }

      visiting.add(name);
      path.push(name);

      const project = this.projects.get(name);
      if (project && project.dependencies) {
        for (const dep of project.dependencies) {
          if (!this.projects.has(dep)) {
            throw new Error(
              `Dependency not found: ${dep} (required by ${name})`
            );
          }

          const depProject = this.projects.get(dep);
          if (depProject && !depProject.enabled) {
            logger.warn(
              `Project ${name} depends on disabled project ${dep}`
            );
          }

          visit(dep, [...path]);
        }
      }

      visiting.delete(name);
      visited.add(name);
      order.push(name);
    };

    // 按优先级排序后访问
    const sorted = Array.from(this.projects.keys()).sort((a, b) => {
      const pa = this.projects.get(a)!.priority || 0;
      const pb = this.projects.get(b)!.priority || 0;
      return pb - pa; // 优先级高的先访问
    });

    for (const name of sorted) {
      try {
        visit(name);
      } catch (error) {
        logger.error(`Failed to resolve dependencies for ${name}`, { error });
        throw error;
      }
    }

    this.loadOrder = order;

    logger.info('Project load order resolved', {
      order: order.join(' -> ')
    });
  }

  /**
   * 验证项目配置
   *
   * @param config - 项目配置
   * @throws 如果配置无效
   */
  private validateConfig(config: ProjectConfig): void {
    const errors: string[] = [];

    // 必需字段验证
    if (!config.projectName) {
      errors.push('projectName is required');
    }

    if (!config.database?.name) {
      errors.push('database.name is required');
    }

    if (!config.routes?.prefix) {
      errors.push('routes.prefix is required');
    }

    if (!config.routes?.factory) {
      errors.push('routes.factory is required');
    }

    // 格式验证
    if (config.projectName && !/^[a-z0-9-_]+$/.test(config.projectName)) {
      errors.push(
        'projectName must contain only lowercase letters, numbers, hyphens and underscores'
      );
    }

    if (config.routes?.prefix && !config.routes.prefix.startsWith('/')) {
      errors.push('routes.prefix must start with /');
    }

    if (config.priority !== undefined && config.priority < 0) {
      errors.push('priority must be non-negative');
    }

    // 依赖验证
    if (config.dependencies) {
      if (!Array.isArray(config.dependencies)) {
        errors.push('dependencies must be an array');
      } else if (config.dependencies.includes(config.projectName)) {
        errors.push('project cannot depend on itself');
      }
    }

    if (errors.length > 0) {
      throw new Error(
        `Invalid project config for ${config.projectName || 'unknown'}:\n` +
        errors.map(e => `  - ${e}`).join('\n')
      );
    }
  }

  /**
   * 获取项目统计信息
   *
   * @returns 统计信息对象
   */
  getStatistics(): {
    total: number;
    enabled: number;
    disabled: number;
    loaded: number;
    failed: number;
  } {
    const all = Array.from(this.runtimeInfo.values());

    return {
      total: all.length,
      enabled: all.filter(p => p.config.enabled).length,
      disabled: all.filter(p => !p.config.enabled).length,
      loaded: all.filter(p => p.status === ProjectLoadStatus.LOADED).length,
      failed: all.filter(p => p.status === ProjectLoadStatus.FAILED).length
    };
  }

  /**
   * 清空注册表（主要用于测试）
   */
  clear(): void {
    this.projects.clear();
    this.runtimeInfo.clear();
    this.loadOrder = [];
  }
}

// 导出单例
export const projectRegistry = new ProjectRegistry();
