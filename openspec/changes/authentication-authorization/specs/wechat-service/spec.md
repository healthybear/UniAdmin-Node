# 微信服务规范

## 概述
实现微信小程序登录功能，支持通过微信 code 换取 openId 和 session_key，以及获取用户信息。

## 能力定义

### 核心功能
- 微信小程序登录（code 换取 openId）
- 获取微信用户信息
- 解密微信加密数据
- 支持多个小程序配置（通过 appId 区分）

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
  wechat: {
    miniPrograms: {
      // 默认小程序
      default: {
        appId: '',
        appSecret: ''
      },
      // 可以配置多个小程序
      // 'another-app': {
      //   appId: '',
      //   appSecret: ''
      // }
    }
  }
};
```

### 环境变量
```
# 微信小程序配置
WECHAT_MINI_PROGRAM_APP_ID=wx1234567890abcdef
WECHAT_MINI_PROGRAM_APP_SECRET=your-app-secret-32-characters-long

# 如果有多个小程序，可以添加更多配置
# WECHAT_MINI_PROGRAM_ANOTHER_APP_ID=wx...
# WECHAT_MINI_PROGRAM_ANOTHER_APP_SECRET=...
```

### 类型定义

```typescript
// src/shared/auth/types/wechat.types.ts
export interface WechatLoginResult {
  openid: string;
  session_key: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

export interface WechatUserInfo {
  openId: string;
  nickName: string;
  gender: number;
  language: string;
  city: string;
  province: string;
  country: string;
  avatarUrl: string;
  unionId?: string;
}

export interface WechatPhoneInfo {
  phoneNumber: string;
  purePhoneNumber: string;
  countryCode: string;
}

export interface DecryptedData {
  watermark: {
    appid: string;
    timestamp: number;
  };
  [key: string]: any;
}

export interface MiniProgramConfig {
  appId: string;
  appSecret: string;
}
```

### 服务实现

```typescript
// src/shared/auth/services/wechat.service.ts
import axios from 'axios';
import crypto from 'crypto';
import config from '@/config';
import { logger } from '@/shared/utils/logger';
import { BusinessError } from '@/shared/errors/BusinessError';
import { ERROR_CODES } from '@/shared/constants/errorCodes';
import type {
  WechatLoginResult,
  WechatUserInfo,
  WechatPhoneInfo,
  DecryptedData,
  MiniProgramConfig
} from '../types/wechat.types';

class WechatService {
  private readonly miniPrograms: Map<string, MiniProgramConfig>;
  private readonly apiBaseUrl = 'https://api.weixin.qq.com';

  constructor() {
    this.miniPrograms = new Map();
    
    // 加载小程序配置
    const programs = config.wechat.miniPrograms;
    for (const [key, value] of Object.entries(programs)) {
      if (value.appId && value.appSecret) {
        this.miniPrograms.set(key, value as MiniProgramConfig);
      }
    }

    if (this.miniPrograms.size === 0) {
      logger.warn('No WeChat mini program configured');
    }
  }

  /**
   * 微信小程序登录（code 换取 openId）
   */
  async login(code: string, appKey: string = 'default'): Promise<WechatLoginResult> {
    const config = this.getMiniProgramConfig(appKey);

    try {
      const response = await axios.get(`${this.apiBaseUrl}/sns/jscode2session`, {
        params: {
          appid: config.appId,
          secret: config.appSecret,
          js_code: code,
          grant_type: 'authorization_code'
        }
      });

      const data: WechatLoginResult = response.data;

      // 检查错误
      if (data.errcode) {
        logger.error(`WeChat login failed: ${data.errcode} - ${data.errmsg}`);
        throw new BusinessError(
          ERROR_CODES.WECHAT_LOGIN_FAILED,
          this.getErrorMessage(data.errcode)
        );
      }

      // 验证返回数据
      if (!data.openid || !data.session_key) {
        throw new BusinessError(
          ERROR_CODES.WECHAT_LOGIN_FAILED,
          '微信登录失败，返回数据不完整'
        );
      }

      logger.info(`WeChat login success, openid: ${this.maskOpenId(data.openid)}`);

      return data;
    } catch (error) {
      if (error instanceof BusinessError) {
        throw error;
      }

      logger.error('WeChat login error:', error);
      throw new BusinessError(
        ERROR_CODES.WECHAT_API_ERROR,
        '微信服务异常，请稍后重试'
      );
    }
  }

  /**
   * 解密微信加密数据
   */
  decryptData(
    encryptedData: string,
    iv: string,
    sessionKey: string,
    appKey: string = 'default'
  ): DecryptedData {
    const config = this.getMiniProgramConfig(appKey);

    try {
      // Base64 解码
      const sessionKeyBuffer = Buffer.from(sessionKey, 'base64');
      const encryptedDataBuffer = Buffer.from(encryptedData, 'base64');
      const ivBuffer = Buffer.from(iv, 'base64');

      // AES-128-CBC 解密
      const decipher = crypto.createDecipheriv('aes-128-cbc', sessionKeyBuffer, ivBuffer);
      decipher.setAutoPadding(true);

      let decoded = decipher.update(encryptedDataBuffer, undefined, 'utf8');
      decoded += decipher.final('utf8');

      const decryptedData: DecryptedData = JSON.parse(decoded);

      // 验证 watermark
      if (decryptedData.watermark.appid !== config.appId) {
        throw new BusinessError(
          ERROR_CODES.WECHAT_DECRYPT_FAILED,
          '数据解密失败，appId 不匹配'
        );
      }

      return decryptedData;
    } catch (error) {
      if (error instanceof BusinessError) {
        throw error;
      }

      logger.error('WeChat decrypt error:', error);
      throw new BusinessError(
        ERROR_CODES.WECHAT_DECRYPT_FAILED,
        '数据解密失败'
      );
    }
  }

  /**
   * 解密微信用户信息
   */
  decryptUserInfo(
    encryptedData: string,
    iv: string,
    sessionKey: string,
    appKey: string = 'default'
  ): WechatUserInfo {
    const data = this.decryptData(encryptedData, iv, sessionKey, appKey);

    return {
      openId: data.openId,
      nickName: data.nickName,
      gender: data.gender,
      language: data.language,
      city: data.city,
      province: data.province,
      country: data.country,
      avatarUrl: data.avatarUrl,
      unionId: data.unionId
    };
  }

  /**
   * 解密微信手机号
   */
  decryptPhoneNumber(
    encryptedData: string,
    iv: string,
    sessionKey: string,
    appKey: string = 'default'
  ): WechatPhoneInfo {
    const data = this.decryptData(encryptedData, iv, sessionKey, appKey);

    return {
      phoneNumber: data.phoneNumber,
      purePhoneNumber: data.purePhoneNumber,
      countryCode: data.countryCode
    };
  }

  /**
   * 获取小程序配置
   */
  private getMiniProgramConfig(appKey: string): MiniProgramConfig {
    const config = this.miniPrograms.get(appKey);
    
    if (!config) {
      throw new BusinessError(
        ERROR_CODES.WECHAT_CONFIG_NOT_FOUND,
        `微信小程序配置不存在: ${appKey}`
      );
    }

    return config;
  }

  /**
   * 获取错误信息
   */
  private getErrorMessage(errcode: number): string {
    const errorMessages: Record<number, string> = {
      40029: '无效的 code',
      45011: '访问频率过快，请稍后重试',
      40163: 'code 已被使用',
      -1: '系统繁忙，请稍后重试'
    };

    return errorMessages[errcode] || `微信登录失败 (${errcode})`;
  }

  /**
   * openId 脱敏
   */
  private maskOpenId(openId: string): string {
    if (openId.length < 8) return openId;
    return openId.substring(0, 4) + '****' + openId.substring(openId.length - 4);
  }

  /**
   * 检查小程序配置是否存在
   */
  hasMiniProgram(appKey: string): boolean {
    return this.miniPrograms.has(appKey);
  }

  /**
   * 获取所有已配置的小程序 key
   */
  getMiniProgramKeys(): string[] {
    return Array.from(this.miniPrograms.keys());
  }
}

export const wechatService = new WechatService();
export default wechatService;
```

### 使用示例

#### 1. 微信小程序登录
```typescript
import wechatService from '@/shared/auth/services/wechat.service';
import { User } from '@/shared/models/User';
import jwtService from '@/shared/auth/services/jwt.service';

// 小程序端调用 wx.login() 获取 code，然后发送到后端
async function wechatLogin(req, res) {
  const { code, deviceInfo } = req.body;

  try {
    // 1. 通过 code 换取 openId
    const wechatData = await wechatService.login(code);

    // 2. 查找或创建用户
    let user = await User.findByWechatOpenId(wechatData.openid);
    
    if (!user) {
      user = await User.create({
        wechatOpenId: wechatData.openid,
        wechatUnionId: wechatData.unionid,
        globalRole: 'user',
        status: 'active'
      });
    }

    // 3. 更新最后登录时间
    user.updateLastLogin();
    await user.save();

    // 4. 生成 token
    const tokens = await jwtService.generateTokenPair(user, deviceInfo);

    res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: user.toSafeJSON()
    });
  } catch (error) {
    if (error instanceof BusinessError) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: '登录失败' });
    }
  }
}
```

#### 2. 获取微信用户信息（已废弃，仅作参考）
```typescript
// 注意：微信已废弃 getUserInfo 接口，现在需要使用按钮授权
// 这里仅作为解密示例

async function getWechatUserInfo(req, res) {
  const { encryptedData, iv, sessionKey } = req.body;

  try {
    const userInfo = wechatService.decryptUserInfo(encryptedData, iv, sessionKey);
    
    // 更新用户信息
    const user = await User.findByWechatOpenId(userInfo.openId);
    if (user) {
      user.nickname = userInfo.nickName;
      user.avatar = userInfo.avatarUrl;
      if (userInfo.unionId) {
        user.wechatUnionId = userInfo.unionId;
      }
      await user.save();
    }

    res.json({ userInfo });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}
```

#### 3. 获取微信手机号
```typescript
// 小程序端使用 <button open-type="getPhoneNumber"> 获取手机号
async function getWechatPhoneNumber(req, res) {
  const { encryptedData, iv, sessionKey } = req.body;
  const userId = req.user.userId;

  try {
    const phoneInfo = wechatService.decryptPhoneNumber(encryptedData, iv, sessionKey);
    
    // 绑定手机号到用户
    const user = await User.findById(userId);
    if (user) {
      user.phone = phoneInfo.purePhoneNumber;
      await user.save();
    }

    res.json({ phone: phoneInfo.purePhoneNumber });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}
```

#### 4. 多小程序支持
```typescript
// 不同的小程序使用不同的 appKey
const wechatData1 = await wechatService.login(code, 'default');
const wechatData2 = await wechatService.login(code, 'another-app');

// 检查小程序是否配置
if (wechatService.hasMiniProgram('my-app')) {
  // 使用该小程序配置
}

// 获取所有已配置的小程序
const appKeys = wechatService.getMiniProgramKeys();
```

### 错误码定义

```typescript
// src/shared/constants/errorCodes.ts
export const ERROR_CODES = {
  // ... 其他错误码
  
  // 微信相关错误码 (3100-3199)
  WECHAT_LOGIN_FAILED: 3101,
  WECHAT_API_ERROR: 3102,
  WECHAT_DECRYPT_FAILED: 3103,
  WECHAT_CONFIG_NOT_FOUND: 3104
};
```

### 小程序端集成示例

```javascript
// 小程序端代码示例
// pages/login/login.js

// 1. 微信登录
async function wechatLogin() {
  try {
    // 获取 code
    const { code } = await wx.login();
    
    // 发送到后端
    const res = await wx.request({
      url: 'https://your-api.com/api/auth/wechat/login',
      method: 'POST',
      data: {
        code,
        deviceInfo: {
          platform: 'wechat-miniprogram',
          deviceId: getDeviceId(),
          appVersion: '1.0.0'
        }
      }
    });

    // 保存 token
    wx.setStorageSync('accessToken', res.data.accessToken);
    wx.setStorageSync('refreshToken', res.data.refreshToken);
    
    // 跳转到首页
    wx.switchTab({ url: '/pages/index/index' });
  } catch (error) {
    wx.showToast({ title: '登录失败', icon: 'none' });
  }
}

// 2. 获取手机号
async function getPhoneNumber(e) {
  const { encryptedData, iv } = e.detail;
  const sessionKey = wx.getStorageSync('sessionKey');

  try {
    const res = await wx.request({
      url: 'https://your-api.com/api/auth/wechat/phone',
      method: 'POST',
      header: {
        'Authorization': `Bearer ${wx.getStorageSync('accessToken')}`
      },
      data: { encryptedData, iv, sessionKey }
    });

    wx.showToast({ title: '手机号绑定成功' });
  } catch (error) {
    wx.showToast({ title: '获取手机号失败', icon: 'none' });
  }
}
```

### 安全考虑

1. **AppSecret 保护**
   - AppSecret 必须保存在服务端
   - 通过环境变量配置，不提交到代码仓库
   - 定期更换 AppSecret

2. **Session Key 管理**
   - Session Key 不应该传输到客户端
   - 如果需要解密数据，应该在服务端完成
   - Session Key 有时效性，需要及时刷新

3. **数据解密**
   - 验证 watermark 中的 appId
   - 使用 try-catch 捕获解密错误
   - 不在日志中记录敏感数据

4. **OpenId 脱敏**
   - 日志中不记录完整的 openId
   - 使用 maskOpenId 方法脱敏

### 微信 API 限流

微信 API 有调用频率限制，建议：
1. 使用 Redis 缓存 session_key（如果需要）
2. 避免频繁调用 jscode2session 接口
3. 实现重试机制（针对 45011 错误）

## 文件清单

```
src/
└─ shared/
    └─ auth/
        ├─ types/
        │   └─ wechat.types.ts     # 微信类型定义
        └─ services/
            └─ wechat.service.ts   # 微信服务实现
```

## 验收标准

- [ ] WechatService 类实现完整
- [ ] 支持微信小程序登录（code 换取 openId）
- [ ] 支持解密微信加密数据
- [ ] 支持解密用户信息
- [ ] 支持解密手机号
- [ ] 支持多个小程序配置
- [ ] 实现 openId 脱敏
- [ ] 添加完整的错误处理
- [ ] 添加完整的 TypeScript 类型定义
- [ ] 通过所有测试用例
