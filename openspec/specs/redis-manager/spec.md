# Redis 连接管理规范

## 概述
实现 Redis 连接管理器，提供连接池管理、健康检查、优雅关闭等功能。

## 能力定义

### 核心功能
- Redis 连接初始化和配置
- 连接池管理
- 自动重连机制
- 健康检查
- 优雅关闭
- 错误处理和日志记录

## 技术规范

### 依赖包
```json
{
  "ioredis": "^5.3.2",
  "@types/ioredis": "^5.0.0"
}
```

### 配置结构
```typescript
// config/default.ts
export default {
  redis: {
    host: 'localhost',
    port: 6379,
    password: '',
    db: 0,
    keyPrefix: 'uni-admin:',
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    retryStrategy: (times: number) => {
      if (times > 10) return null;
      return Math.min(times * 50, 2000);
    },
    reconnectOnError: (err: Error) => {
      const targetError = 'READONLY';
      if (err.message.includes(targetError)) {
        return true;
      }
      return false;
    }
  }
};
```

### 环境变量
```
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
```

### 类设计

#### RedisManager 类
```typescript
import Redis from 'ioredis';
import { logger } from '../utils/logger';
import config from '../../config';

class RedisManager {
  private client: Redis | null = null;
  private isConnected: boolean = false;

  /**
   * 初始化 Redis 连接
   */
  async connect(): Promise<void>;

  /**
   * 获取 Redis 客户端实例
   */
  getClient(): Redis;

  /**
   * 检查连接状态
   */
  isHealthy(): boolean;

  /**
   * 获取详细健康状态
   */
  async getHealthStatus(): Promise<{
    connected: boolean;
    latency?: number;
    error?: string;
  }>;

  /**
   * 关闭连接
   */
  async disconnect(): Promise<void>;
}

export const redisManager = new RedisManager();
export default redisManager;
```

### 实现要点

#### 1. 连接初始化
```typescript
async connect(): Promise<void> {
  if (this.client) {
    logger.warn('Redis client already exists');
    return;
  }

  try {
    this.client = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password || undefined,
      db: config.redis.db,
      keyPrefix: config.redis.keyPrefix,
      maxRetriesPerRequest: config.redis.maxRetriesPerRequest,
      enableReadyCheck: config.redis.enableReadyCheck,
      retryStrategy: config.redis.retryStrategy,
      reconnectOnError: config.redis.reconnectOnError
    });

    // 监听事件
    this.client.on('connect', () => {
      logger.info('Redis connecting...');
    });

    this.client.on('ready', () => {
      this.isConnected = true;
      logger.info('Redis connected successfully');
    });

    this.client.on('error', (err) => {
      logger.error('Redis error:', err);
    });

    this.client.on('close', () => {
      this.isConnected = false;
      logger.warn('Redis connection closed');
    });

    this.client.on('reconnecting', () => {
      logger.info('Redis reconnecting...');
    });

    // 等待连接就绪
    await this.client.ping();
    
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
    throw error;
  }
}
```

#### 2. 健康检查
```typescript
async getHealthStatus(): Promise<{
  connected: boolean;
  latency?: number;
  error?: string;
}> {
  if (!this.client || !this.isConnected) {
    return { connected: false, error: 'Not connected' };
  }

  try {
    const start = Date.now();
    await this.client.ping();
    const latency = Date.now() - start;
    
    return { connected: true, latency };
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
```

#### 3. 优雅关闭
```typescript
async disconnect(): Promise<void> {
  if (!this.client) {
    return;
  }

  try {
    await this.client.quit();
    this.client = null;
    this.isConnected = false;
    logger.info('Redis disconnected gracefully');
  } catch (error) {
    logger.error('Error disconnecting Redis:', error);
    // 强制关闭
    this.client.disconnect();
    this.client = null;
    this.isConnected = false;
  }
}
```

### 使用示例

#### 在 server.ts 中初始化
```typescript
import redisManager from './shared/redis';

async function startServer() {
  try {
    // 初始化 Redis
    await redisManager.connect();
    
    // 初始化数据库
    await dbManager.connect('demo', config.database.uri);
    
    // 启动服务器
    const server = app.listen(config.server.port, () => {
      logger.info(`Server running on port ${config.server.port}`);
    });

    // 优雅关闭
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, shutting down gracefully');
      server.close(async () => {
        await redisManager.disconnect();
        await dbManager.disconnectAll();
        process.exit(0);
      });
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}
```

#### 在业务代码中使用
```typescript
import redisManager from '@/shared/redis';

// 设置值
const redis = redisManager.getClient();
await redis.set('key', 'value', 'EX', 300);

// 获取值
const value = await redis.get('key');

// 删除值
await redis.del('key');

// 使用 Hash
await redis.hset('user:123', 'name', 'John');
const name = await redis.hget('user:123', 'name');
```

### 错误处理

#### 连接失败
- 记录详细错误日志
- 抛出异常，阻止服务启动
- 提示检查 Redis 配置和服务状态

#### 运行时错误
- 自动重连（根据 retryStrategy）
- 记录错误日志
- 业务代码需要处理 Redis 操作失败的情况

### 测试要点

1. **连接测试**
   - 正常连接
   - 连接失败（错误的 host/port）
   - 密码认证

2. **重连测试**
   - 模拟 Redis 服务重启
   - 验证自动重连机制

3. **健康检查测试**
   - 连接正常时的状态
   - 连接断开时的状态
   - 延迟测量

4. **优雅关闭测试**
   - 正常关闭流程
   - 关闭时有未完成操作

## 文件清单

```
src/
├─ shared/
│   └─ redis/
│       ├─ RedisManager.ts    # Redis 管理类实现
│       └─ index.ts           # 导出文件
└─ config/
    ├─ validation.ts          # 添加 Redis 配置验证
    └─ default.ts             # 添加 Redis 配置
```

## 验收标准

- [ ] RedisManager 类实现完整
- [ ] 支持连接初始化和配置
- [ ] 实现自动重连机制
- [ ] 实现健康检查接口
- [ ] 实现优雅关闭
- [ ] 在 server.ts 中集成
- [ ] 添加完整的错误处理和日志
- [ ] 通过所有测试用例
