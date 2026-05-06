# 短信服务规范

## 概述
实现短信验证码发送和验证功能，支持发送频率限制、验证次数限制和验证码过期机制。

## 能力定义

### 核心功能
- 发送短信验证码
- 验证短信验证码
- 发送频率限制（60 秒内只能发送一次）
- 验证次数限制（5 次错误后锁定）
- 验证码过期（5 分钟有效期）
- 验证成功后自动删除

## 技术规范

### 依赖包
```json
{
  "axios": "^1.6.7"
}
```

### 配置结构
```typescript
// config/default.ts
export default {
  sms: {
    provider: 'aliyun',  // 短信服务商：aliyun, tencent, mock
    aliyun: {
      accessKeyId: '',
      accessKeySecret: '',
      signName: '',
      templateCode: ''
    },
    tencent: {
      secretId: '',
      secretKey: '',
      sdkAppId: '',
      signName: '',
      templateId: ''
    },
    // 验证码配置
    codeLength: 6,
    codeExpiry: 300,        // 5 分钟（秒）
    sendInterval: 60,       // 发送间隔 60 秒
    maxVerifyAttempts: 5    // 最大验证次数
  }
};
```

### 环境变量
```
# 阿里云短信
SMS_PROVIDER=aliyun
ALIYUN_SMS_ACCESS_KEY_ID=your-access-key-id
ALIYUN_SMS_ACCESS_KEY_SECRET=your-access-key-secret
ALIYUN_SMS_SIGN_NAME=your-sign-name
ALIYUN_SMS_TEMPLATE_CODE=SMS_123456789

# 腾讯云短信
# SMS_PROVIDER=tencent
# TENCENT_SMS_SECRET_ID=your-secret-id
# TENCENT_SMS_SECRET_KEY=your-secret-key
# TENCENT_SMS_SDK_APP_ID=your-sdk-app-id
# TENCENT_SMS_SIGN_NAME=your-sign-name
# TENCENT_SMS_TEMPLATE_ID=123456
```

### 类型定义

```typescript
// src/shared/auth/types/sms.types.ts
export interface SMSCodeData {
  code: string;
  phone: string;
  createdAt: number;
  expiresAt: number;
  attempts: number;
}

export interface SendSMSResult {
  success: boolean;
  message: string;
  requestId?: string;
}

export interface VerifySMSResult {
  success: boolean;
  message: string;
}
```

### 服务实现

```typescript
// src/shared/auth/services/sms.service.ts
import { randomInt } from 'crypto';
import config from '@/config';
import redisManager from '@/shared/redis';
import { logger } from '@/shared/utils/logger';
import { BusinessError } from '@/shared/errors/BusinessError';
import { ERROR_CODES } from '@/shared/constants/errorCodes';
import type { SMSCodeData, SendSMSResult, VerifySMSResult } from '../types/sms.types';

class SMSService {
  private readonly provider: string;
  private readonly codeLength: number;
  private readonly codeExpiry: number;
  private readonly sendInterval: number;
  private readonly maxVerifyAttempts: number;

  constructor() {
    this.provider = config.sms.provider;
    this.codeLength = config.sms.codeLength;
    this.codeExpiry = config.sms.codeExpiry;
    this.sendInterval = config.sms.sendInterval;
    this.maxVerifyAttempts = config.sms.maxVerifyAttempts;
  }

  /**
   * 发送短信验证码
   */
  async sendVerificationCode(phone: string): Promise<SendSMSResult> {
    // 验证手机号格式
    if (!this.isValidPhone(phone)) {
      throw new BusinessError(
        ERROR_CODES.VALIDATION_ERROR,
        '手机号格式不正确'
      );
    }

    // 检查发送频率限制
    await this.checkSendInterval(phone);

    // 生成验证码
    const code = this.generateCode();

    // 发送短信
    const result = await this.sendSMS(phone, code);

    if (result.success) {
      // 存储验证码到 Redis
      await this.storeCode(phone, code);
      
      logger.info(`SMS code sent to ${this.maskPhone(phone)}, requestId: ${result.requestId}`);
    } else {
      logger.error(`Failed to send SMS to ${this.maskPhone(phone)}: ${result.message}`);
      throw new BusinessError(
        ERROR_CODES.SMS_SEND_FAILED,
        '短信发送失败，请稍后重试'
      );
    }

    return result;
  }

  /**
   * 验证短信验证码
   */
  async verifyCode(phone: string, code: string): Promise<VerifySMSResult> {
    const redis = redisManager.getClient();
    const key = this.getCodeKey(phone);

    // 获取存储的验证码数据
    const data = await redis.get(key);
    if (!data) {
      throw new BusinessError(
        ERROR_CODES.SMS_CODE_INVALID,
        '验证码不存在或已过期'
      );
    }

    const codeData: SMSCodeData = JSON.parse(data);

    // 检查是否超过最大验证次数
    if (codeData.attempts >= this.maxVerifyAttempts) {
      await redis.del(key);
      throw new BusinessError(
        ERROR_CODES.SMS_CODE_ATTEMPTS_EXCEEDED,
        '验证次数过多，请重新获取验证码'
      );
    }

    // 检查是否过期
    if (Date.now() > codeData.expiresAt) {
      await redis.del(key);
      throw new BusinessError(
        ERROR_CODES.SMS_CODE_EXPIRED,
        '验证码已过期，请重新获取'
      );
    }

    // 验证码错误
    if (codeData.code !== code) {
      // 增加验证次数
      codeData.attempts += 1;
      const ttl = await redis.ttl(key);
      await redis.setex(key, ttl, JSON.stringify(codeData));

      throw new BusinessError(
        ERROR_CODES.SMS_CODE_INVALID,
        `验证码错误，还可以尝试 ${this.maxVerifyAttempts - codeData.attempts} 次`
      );
    }

    // 验证成功，删除验证码
    await redis.del(key);
    logger.info(`SMS code verified for ${this.maskPhone(phone)}`);

    return {
      success: true,
      message: '验证成功'
    };
  }

  /**
   * 检查发送间隔限制
   */
  private async checkSendInterval(phone: string): Promise<void> {
    const redis = redisManager.getClient();
    const key = this.getCodeKey(phone);

    const data = await redis.get(key);
    if (data) {
      const codeData: SMSCodeData = JSON.parse(data);
      const elapsed = Date.now() - codeData.createdAt;

      if (elapsed < this.sendInterval * 1000) {
        const remaining = Math.ceil((this.sendInterval * 1000 - elapsed) / 1000);
        throw new BusinessError(
          ERROR_CODES.SMS_SEND_TOO_FREQUENT,
          `发送过于频繁，请 ${remaining} 秒后再试`
        );
      }
    }
  }

  /**
   * 存储验证码到 Redis
   */
  private async storeCode(phone: string, code: string): Promise<void> {
    const redis = redisManager.getClient();
    const key = this.getCodeKey(phone);

    const codeData: SMSCodeData = {
      code,
      phone,
      createdAt: Date.now(),
      expiresAt: Date.now() + this.codeExpiry * 1000,
      attempts: 0
    };

    await redis.setex(key, this.codeExpiry, JSON.stringify(codeData));
  }

  /**
   * 发送短信（根据配置的服务商）
   */
  private async sendSMS(phone: string, code: string): Promise<SendSMSResult> {
    switch (this.provider) {
      case 'aliyun':
        return this.sendAliyunSMS(phone, code);
      case 'tencent':
        return this.sendTencentSMS(phone, code);
      case 'mock':
        return this.sendMockSMS(phone, code);
      default:
        throw new Error(`Unsupported SMS provider: ${this.provider}`);
    }
  }

  /**
   * 阿里云短信发送
   */
  private async sendAliyunSMS(phone: string, code: string): Promise<SendSMSResult> {
    // TODO: 实现阿里云短信发送
    // 参考文档：https://help.aliyun.com/document_detail/101414.html
    
    logger.warn('Aliyun SMS not implemented yet, using mock');
    return this.sendMockSMS(phone, code);
  }

  /**
   * 腾讯云短信发送
   */
  private async sendTencentSMS(phone: string, code: string): Promise<SendSMSResult> {
    // TODO: 实现腾讯云短信发送
    // 参考文档：https://cloud.tencent.com/document/product/382/43199
    
    logger.warn('Tencent SMS not implemented yet, using mock');
    return this.sendMockSMS(phone, code);
  }

  /**
   * Mock 短信发送（开发环境使用）
   */
  private async sendMockSMS(phone: string, code: string): Promise<SendSMSResult> {
    logger.info(`[MOCK SMS] Send to ${this.maskPhone(phone)}, code: ${code}`);
    
    return {
      success: true,
      message: '发送成功（Mock）',
      requestId: `mock-${Date.now()}`
    };
  }

  /**
   * 生成随机验证码
   */
  private generateCode(): string {
    const min = Math.pow(10, this.codeLength - 1);
    const max = Math.pow(10, this.codeLength) - 1;
    return randomInt(min, max).toString();
  }

  /**
   * 验证手机号格式
   */
  private isValidPhone(phone: string): boolean {
    return /^1[3-9]\d{9}$/.test(phone);
  }

  /**
   * 手机号脱敏
   */
  private maskPhone(phone: string): string {
    if (phone.length !== 11) return phone;
    return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
  }

  /**
   * 生成 Redis key
   */
  private getCodeKey(phone: string): string {
    return `sms:code:${phone}`;
  }
}

export const smsService = new SMSService();
export default smsService;
```

### 阿里云短信实现示例

```typescript
// 阿里云短信 SDK 集成示例
import axios from 'axios';
import crypto from 'crypto';

private async sendAliyunSMS(phone: string, code: string): Promise<SendSMSResult> {
  const { accessKeyId, accessKeySecret, signName, templateCode } = config.sms.aliyun;

  // 构建请求参数
  const params = {
    PhoneNumbers: phone,
    SignName: signName,
    TemplateCode: templateCode,
    TemplateParam: JSON.stringify({ code }),
    RegionId: 'cn-hangzhou',
    Action: 'SendSms',
    Version: '2017-05-25',
    AccessKeyId: accessKeyId,
    SignatureMethod: 'HMAC-SHA1',
    Timestamp: new Date().toISOString(),
    SignatureVersion: '1.0',
    SignatureNonce: crypto.randomBytes(16).toString('hex'),
    Format: 'JSON'
  };

  // 计算签名
  const signature = this.calculateAliyunSignature(params, accessKeySecret);
  params['Signature'] = signature;

  try {
    const response = await axios.get('https://dysmsapi.aliyuncs.com/', { params });
    
    if (response.data.Code === 'OK') {
      return {
        success: true,
        message: '发送成功',
        requestId: response.data.RequestId
      };
    } else {
      return {
        success: false,
        message: response.data.Message || '发送失败'
      };
    }
  } catch (error) {
    logger.error('Aliyun SMS error:', error);
    return {
      success: false,
      message: '短信服务异常'
    };
  }
}

private calculateAliyunSignature(params: any, secret: string): string {
  // 阿里云签名算法实现
  // 参考：https://help.aliyun.com/document_detail/101343.html
  // ...
}
```

### 使用示例

#### 1. 发送验证码
```typescript
import smsService from '@/shared/auth/services/sms.service';

// 发送验证码
try {
  await smsService.sendVerificationCode('13800138000');
  res.json({ message: '验证码已发送' });
} catch (error) {
  if (error instanceof BusinessError) {
    res.status(400).json({ message: error.message });
  }
}
```

#### 2. 验证验证码
```typescript
// 验证验证码
try {
  await smsService.verifyCode('13800138000', '123456');
  // 验证成功，继续登录流程
} catch (error) {
  if (error instanceof BusinessError) {
    res.status(400).json({ message: error.message });
  }
}
```

### 错误码定义

```typescript
// src/shared/constants/errorCodes.ts
export const ERROR_CODES = {
  // ... 其他错误码
  
  // 短信相关错误码 (3000-3099)
  SMS_SEND_FAILED: 3001,
  SMS_SEND_TOO_FREQUENT: 3002,
  SMS_CODE_INVALID: 3003,
  SMS_CODE_EXPIRED: 3004,
  SMS_CODE_ATTEMPTS_EXCEEDED: 3005
};
```

### 安全考虑

1. **发送频率限制**
   - 同一手机号 60 秒内只能发送一次
   - 防止短信轰炸攻击

2. **验证次数限制**
   - 同一验证码最多验证 5 次
   - 超过次数后自动失效

3. **验证码过期**
   - 5 分钟有效期
   - 验证成功后立即删除

4. **手机号脱敏**
   - 日志中不记录完整手机号
   - 使用 maskPhone 方法脱敏

5. **IP 限流**
   - 建议在路由层添加 IP 限流中间件
   - 防止恶意请求

### 开发环境配置

```typescript
// config/development.ts
export default {
  sms: {
    provider: 'mock',  // 开发环境使用 mock
    // 其他配置...
  }
};

// config/production.ts
export default {
  sms: {
    provider: 'aliyun',  // 生产环境使用真实服务商
    // 其他配置...
  }
};
```

### 测试要点

1. **发送测试**
   - 正常发送
   - 手机号格式错误
   - 发送频率限制

2. **验证测试**
   - 验证码正确
   - 验证码错误
   - 验证码过期
   - 超过最大验证次数

3. **并发测试**
   - 同一手机号并发发送
   - 同一手机号并发验证

## 文件清单

```
src/
└─ shared/
    └─ auth/
        ├─ types/
        │   └─ sms.types.ts        # 短信类型定义
        └─ services/
            └─ sms.service.ts      # 短信服务实现
```

## 验收标准

- [ ] SMSService 类实现完整
- [ ] 支持发送短信验证码
- [ ] 支持验证短信验证码
- [ ] 实现发送频率限制（60 秒）
- [ ] 实现验证次数限制（5 次）
- [ ] 实现验证码过期机制（5 分钟）
- [ ] 实现手机号脱敏
- [ ] 支持多种短信服务商（阿里云、腾讯云、Mock）
- [ ] 添加完整的错误处理
- [ ] 添加完整的 TypeScript 类型定义
- [ ] 通过所有测试用例
